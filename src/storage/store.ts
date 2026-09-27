import { DatabaseSync } from "node:sqlite";
import { dirname } from "node:path";
import {
  canonical,
  hash,
  redact,
  now,
  confined,
  directory,
  bounded,
} from "../core.js";
import {
  nodeSchema,
  evidenceSchema,
  taskSchema,
  scopeSchema,
  type NodeInput,
} from "../schema.js";

export class Store {
  db: DatabaseSync;
  constructor(path = "data/sentinel.sqlite") {
    const file = confined(path);
    directory(dirname(file));
    this.db = new DatabaseSync(file);
    this.db.exec(
      "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL;",
    );
    const version = Number(
      (this.db.prepare("PRAGMA user_version").get() as any).user_version,
    );
    if (version > 1)
      throw new Error("Database schema is newer than this binary");
    if (version === 0)
      this.db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE projects(id TEXT PRIMARY KEY, name TEXT NOT NULL, created TEXT NOT NULL);
      CREATE TABLE blobs(hash TEXT PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE nodes(id TEXT PRIMARY KEY,project TEXT NOT NULL REFERENCES projects(id),entity TEXT NOT NULL,type TEXT NOT NULL,state TEXT NOT NULL,layer TEXT NOT NULL,summary TEXT NOT NULL,blob TEXT NOT NULL REFERENCES blobs(hash),provenance TEXT NOT NULL,version INTEGER NOT NULL,created TEXT NOT NULL,UNIQUE(project,entity,version));
      CREATE INDEX nodes_project_entity ON nodes(project,entity,version DESC);
      CREATE INDEX nodes_project_type ON nodes(project,type,created DESC);
      CREATE VIRTUAL TABLE search USING fts5(id UNINDEXED,project UNINDEXED,summary,tokenize='unicode61');
      CREATE TABLE edges(project TEXT NOT NULL REFERENCES projects(id),source TEXT NOT NULL REFERENCES nodes(id),relation TEXT NOT NULL,target TEXT NOT NULL REFERENCES nodes(id),created TEXT NOT NULL,PRIMARY KEY(project,source,relation,target));
      CREATE INDEX edges_target ON edges(project,target);
      CREATE TABLE evidence(id TEXT NOT NULL,project TEXT NOT NULL REFERENCES projects(id),blob TEXT NOT NULL REFERENCES blobs(hash),kind TEXT NOT NULL,source TEXT NOT NULL,description TEXT NOT NULL,captured TEXT NOT NULL,created TEXT NOT NULL,PRIMARY KEY(project,id));
      CREATE TABLE scopes(project TEXT NOT NULL REFERENCES projects(id),version INTEGER NOT NULL,data TEXT NOT NULL,created TEXT NOT NULL,PRIMARY KEY(project,version));
      CREATE TABLE tasks(project TEXT NOT NULL REFERENCES projects(id),task TEXT NOT NULL,version INTEGER NOT NULL,data TEXT NOT NULL,signature TEXT,status TEXT NOT NULL,created TEXT NOT NULL,PRIMARY KEY(project,task,version));
      CREATE INDEX tasks_signature ON tasks(project,signature,created DESC);
      CREATE TABLE decisions(project TEXT NOT NULL REFERENCES projects(id),finding TEXT NOT NULL,version INTEGER NOT NULL,input TEXT NOT NULL,result TEXT NOT NULL,created TEXT NOT NULL,PRIMARY KEY(project,finding,version));
      CREATE TABLE feedback(id INTEGER PRIMARY KEY,project TEXT NOT NULL REFERENCES projects(id),finding TEXT NOT NULL,decision_version INTEGER NOT NULL,correction TEXT NOT NULL,reason TEXT NOT NULL,reviewer TEXT NOT NULL,created TEXT NOT NULL);
      CREATE TABLE audit(seq INTEGER PRIMARY KEY,project TEXT NOT NULL REFERENCES projects(id),action TEXT NOT NULL,details TEXT NOT NULL,created TEXT NOT NULL,previous TEXT NOT NULL,digest TEXT NOT NULL);
      CREATE TABLE cache(project TEXT NOT NULL REFERENCES projects(id),key TEXT NOT NULL,revision INTEGER NOT NULL,value TEXT NOT NULL,PRIMARY KEY(project,key));
      CREATE TABLE requests(project TEXT NOT NULL REFERENCES projects(id),created_ms INTEGER NOT NULL);
      CREATE INDEX request_window ON requests(project,created_ms);
      PRAGMA user_version=1; COMMIT;`);
  }
  close() {
    this.db.close();
  }
  transaction<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const r = fn();
      this.db.exec("COMMIT");
      return r;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  project(project: string) {
    if (!this.db.prepare("SELECT id FROM projects WHERE id=?").get(project))
      throw new Error("Unknown project");
  }
  createProject(id: string, name: string) {
    return this.transaction(() => {
      this.db
        .prepare("INSERT INTO projects VALUES(?,?,?) ON CONFLICT DO NOTHING")
        .run(id, redact(name), now());
      this.audit(id, "project.open", {});
      return { project: id, name };
    });
  }
  blob(value: unknown) {
    const data = canonical(redact(value));
    bounded(JSON.parse(data));
    const h = hash(JSON.parse(data));
    this.db
      .prepare("INSERT INTO blobs VALUES(?,?) ON CONFLICT DO NOTHING")
      .run(h, data);
    return h;
  }
  readBlob(h: string) {
    const row = this.db
      .prepare("SELECT data FROM blobs WHERE hash=?")
      .get(h) as any;
    if (!row) throw new Error("Missing content");
    const value = JSON.parse(row.data);
    if (hash(value) !== h) throw new Error("Content integrity failure");
    return value;
  }
  audit(project: string, action: string, details: unknown) {
    const prev =
      (
        this.db
          .prepare("SELECT digest FROM audit ORDER BY seq DESC LIMIT 1")
          .get() as any
      )?.digest ?? "GENESIS";
    const created = now(),
      safe = redact(details),
      digest = hash({
        project,
        action,
        details: safe,
        created,
        previous: prev,
      });
    this.db
      .prepare(
        "INSERT INTO audit(project,action,details,created,previous,digest) VALUES(?,?,?,?,?,?)",
      )
      .run(project, action, canonical(safe), created, prev, digest);
  }
  events(project: string, after = 0) {
    return this.db
      .prepare(
        "SELECT * FROM audit WHERE project=? AND seq>? ORDER BY seq LIMIT 100",
      )
      .all(project, after);
  }
  verifyAudit() {
    let previous = "GENESIS";
    for (const row of this.db
      .prepare("SELECT * FROM audit ORDER BY seq")
      .iterate() as Iterable<any>) {
      if (
        row.previous !== previous ||
        hash({
          project: row.project,
          action: row.action,
          details: JSON.parse(row.details),
          created: row.created,
          previous,
        }) !== row.digest
      )
        return false;
      previous = row.digest;
    }
    return true;
  }
  revision(project: string) {
    return Number(
      (
        this.db
          .prepare(
            "SELECT COALESCE(MAX(seq),0) AS n FROM audit WHERE project=?",
          )
          .get(project) as any
      ).n,
    );
  }
  registerScope(input: unknown) {
    const s = scopeSchema.parse(input);
    this.project(s.project);
    if (Date.parse(s.scope_expiry) <= Date.now())
      throw new Error("Scope already expired");
    for (const origin of s.allowed_origins) {
      const u = new URL(origin);
      if (
        u.origin !== origin ||
        !["https:", "http:"].includes(u.protocol) ||
        !s.authorized_domains.includes(u.hostname)
      )
        throw new Error(
          "Scope origins must be exact origins in authorized_domains",
        );
    }
    return this.transaction(() => {
      const version = Number(
        (
          this.db
            .prepare(
              "SELECT COALESCE(MAX(version),0)+1 AS n FROM scopes WHERE project=?",
            )
            .get(s.project) as any
        ).n,
      );
      this.db
        .prepare("INSERT INTO scopes VALUES(?,?,?,?)")
        .run(s.project, version, canonical(s), now());
      this.audit(s.project, "scope.register", {
        version,
        authorization_reference: s.authorization_reference,
      });
      return { version, scope: s };
    });
  }
  scope(project: string) {
    const r = this.db
      .prepare(
        "SELECT * FROM scopes WHERE project=? ORDER BY version DESC LIMIT 1",
      )
      .get(project) as any;
    return r
      ? {
          ...JSON.parse(r.data),
          version: r.version,
          expired: Date.parse(JSON.parse(r.data).scope_expiry) <= Date.now(),
        }
      : null;
  }
  evidence(input: unknown) {
    const e = evidenceSchema.parse(input);
    bounded(e);
    this.project(e.project);
    return this.transaction(() => {
      const blob = this.blob(e.artifact);
      const safe = redact(e);
      const evidenceId = hash({ ...safe, artifact: blob });
      this.db
        .prepare(
          "INSERT INTO evidence VALUES(?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING",
        )
        .run(
          evidenceId,
          e.project,
          blob,
          e.kind,
          e.source,
          safe.description,
          e.captured_at,
          now(),
        );
      this.audit(e.project, "evidence.store", { id: evidenceId, blob });
      return {
        id: evidenceId,
        blob,
        redaction: "automatic-v1; review arbitrary free text before import",
      };
    });
  }
  getEvidence(project: string, id: string) {
    const r = this.db
      .prepare("SELECT * FROM evidence WHERE project=? AND id=?")
      .get(project, id) as any;
    if (!r) throw new Error("Evidence not found in project");
    if (
      hash({
        project: r.project,
        kind: r.kind,
        source: r.source,
        captured_at: r.captured,
        description: r.description,
        artifact: r.blob,
      }) !== r.id
    )
      throw new Error("Evidence metadata integrity failure");
    return { ...r, artifact: this.readBlob(r.blob) };
  }
  refs(project: string, ids: string[]) {
    return ids.map((id) => this.getEvidence(project, id));
  }
  putNode(input: unknown) {
    const n = nodeSchema.parse(input);
    bounded(n);
    if (
      n.provenance.source === "MODEL_OUTPUT" &&
      !["HYPOTHESIS", "INFERENCE", "UNTESTED_IDEA"].includes(n.state)
    )
      throw new Error("Model output must retain uncertain epistemic state");
    this.project(n.project);
    this.refs(n.project, n.provenance.evidence);
    return this.transaction(() => {
      const safe = redact(n) as NodeInput;
      const blob = this.blob(safe.content);
      const current = this.latest(n.project, n.entity);
      if (current && hash({ ...safe, content: blob }) === current.identity)
        return { id: current.id, version: current.version, deduplicated: true };
      const version = (current?.version ?? 0) + 1;
      const identity = hash({ ...safe, content: blob }),
        nid = hash({ project: n.project, entity: n.entity, version, identity });
      const provenance = canonical({ ...safe.provenance, identity });
      this.db
        .prepare("INSERT INTO nodes VALUES(?,?,?,?,?,?,?,?,?,?,?)")
        .run(
          nid,
          n.project,
          n.entity,
          n.type,
          n.state,
          n.layer,
          safe.summary,
          blob,
          provenance,
          version,
          now(),
        );
      this.db
        .prepare("INSERT INTO search VALUES(?,?,?)")
        .run(nid, n.project, safe.summary);
      this.audit(n.project, "memory.store", {
        id: nid,
        entity: n.entity,
        version,
      });
      return { id: nid, version, deduplicated: false };
    });
  }
  unpack(r: any) {
    return r
      ? {
          ...r,
          provenance: JSON.parse(r.provenance),
          identity: JSON.parse(r.provenance).identity,
        }
      : null;
  }
  latest(project: string, entity: string) {
    return this.unpack(
      this.db
        .prepare(
          "SELECT * FROM nodes WHERE project=? AND entity=? ORDER BY version DESC LIMIT 1",
        )
        .get(project, entity),
    );
  }
  node(project: string, id: string) {
    const n = this.unpack(
      this.db
        .prepare("SELECT * FROM nodes WHERE project=? AND id=?")
        .get(project, id),
    );
    if (!n) throw new Error("Node not found in project");
    return { ...n, content: this.readBlob(n.blob) };
  }
  nodes(project: string, limit = 100) {
    return this.db
      .prepare(
        "SELECT n.* FROM nodes n WHERE project=? AND version=(SELECT MAX(version) FROM nodes x WHERE x.project=n.project AND x.entity=n.entity) ORDER BY created DESC,rowid DESC LIMIT ?",
      )
      .all(project, limit)
      .map((r) => this.unpack(r));
  }
  search(project: string, query: string, limit = 20) {
    const terms = query.match(/[\p{L}\p{N}_]+/gu)?.slice(0, 20);
    if (!terms?.length) return [];
    const match = terms.map((t) => '"' + t + '"').join(" OR ");
    return this.db
      .prepare(
        "SELECT n.*,bm25(search) AS rank FROM search JOIN nodes n ON n.id=search.id WHERE search MATCH ? AND n.project=? AND n.version=(SELECT MAX(version) FROM nodes x WHERE x.project=n.project AND x.entity=n.entity) ORDER BY rank LIMIT ?",
      )
      .all(match, project, limit)
      .map((r) => this.unpack(r));
  }
  relate(project: string, source: string, relation: string, target: string) {
    this.node(project, source);
    this.node(project, target);
    return this.transaction(() => {
      this.db
        .prepare("INSERT INTO edges VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING")
        .run(project, source, relation, target, now());
      this.audit(project, "graph.relate", { source, relation, target });
      return { source, relation, target };
    });
  }
  graph(project: string, root: string, depth = 2, limit = 50) {
    this.node(project, root);
    const seen = new Set([root]),
      frontier = [root];
    const edges: any[] = [];
    for (let d = 0; d < depth; d++) {
      const current = frontier.splice(0);
      for (const id of current) {
        for (const e of this.db
          .prepare(
            "SELECT * FROM edges WHERE project=? AND (source=? OR target=?) LIMIT ?",
          )
          .all(project, id, id, limit) as any[]) {
          if (
            !edges.some(
              (x) =>
                x.source === e.source &&
                x.target === e.target &&
                x.relation === e.relation,
            )
          )
            edges.push(e);
          for (const next of [e.source, e.target])
            if (!seen.has(next) && seen.size < limit) {
              seen.add(next);
              frontier.push(next);
            }
        }
      }
    }
    return {
      nodes: [...seen].map((id) => this.node(project, id)),
      edges: edges.filter((e) => seen.has(e.source) && seen.has(e.target)),
      bounded: seen.size >= limit,
    };
  }
  putTask(input: unknown) {
    const t = taskSchema.parse(input);
    this.project(t.project);
    this.refs(t.project, t.evidence);
    return this.transaction(() => {
      const version = Number(
        (
          this.db
            .prepare(
              "SELECT COALESCE(MAX(version),0)+1 AS n FROM tasks WHERE project=? AND task=?",
            )
            .get(t.project, t.task) as any
        ).n,
      );
      this.db
        .prepare("INSERT INTO tasks VALUES(?,?,?,?,?,?,?)")
        .run(
          t.project,
          t.task,
          version,
          canonical(redact(t)),
          t.signature ? hash(t.signature) : null,
          t.status,
          now(),
        );
      this.audit(t.project, "task.update", {
        task: t.task,
        version,
        status: t.status,
      });
      return { task: t.task, version };
    });
  }
  tasks(project: string) {
    return this.db
      .prepare(
        "SELECT t.* FROM tasks t WHERE project=? AND version=(SELECT MAX(version) FROM tasks x WHERE x.project=t.project AND x.task=t.task) ORDER BY created DESC,rowid DESC LIMIT 200",
      )
      .all(project)
      .map((r: any) => ({
        ...JSON.parse(r.data),
        version: r.version,
        created: r.created,
      }));
  }
  duplicate(project: string, signature: unknown) {
    const row = this.db
      .prepare(
        "SELECT t.* FROM tasks t WHERE project=? AND signature=? AND status='DONE' AND version=(SELECT MAX(version) FROM tasks x WHERE x.project=t.project AND x.task=t.task) ORDER BY created DESC LIMIT 1",
      )
      .get(project, hash(signature)) as any;
    return row
      ? {
          previously_tested: true,
          ...JSON.parse(row.data),
          timestamp: row.created,
          retest_needed: JSON.parse(row.data).evidence.length === 0,
        }
      : { previously_tested: false, retest_needed: true };
  }
  decision(project: string, finding: string, input: unknown, result: unknown) {
    return this.transaction(() => {
      const version = Number(
        (
          this.db
            .prepare(
              "SELECT COALESCE(MAX(version),0)+1 AS n FROM decisions WHERE project=? AND finding=?",
            )
            .get(project, finding) as any
        ).n,
      );
      this.db
        .prepare("INSERT INTO decisions VALUES(?,?,?,?,?,?)")
        .run(
          project,
          finding,
          version,
          canonical(redact(input)),
          canonical(redact(result)),
          now(),
        );
      this.audit(project, "triage.decision", { finding, version, result });
      return { version, ...(result as object) };
    });
  }
  decisions(project: string) {
    return this.db
      .prepare(
        "SELECT d.* FROM decisions d WHERE project=? AND version=(SELECT MAX(version) FROM decisions x WHERE x.project=d.project AND x.finding=d.finding) ORDER BY created DESC LIMIT 100",
      )
      .all(project)
      .map((r: any) => ({
        ...r,
        input: JSON.parse(r.input),
        result: JSON.parse(r.result),
      }));
  }
  feedback(
    project: string,
    finding: string,
    correction: string,
    reason: string,
    reviewer: string,
  ) {
    const d = this.decisions(project).find((d) => d.finding === finding);
    if (!d) throw new Error("Unknown finding");
    return this.transaction(() => {
      this.db
        .prepare(
          "INSERT INTO feedback(project,finding,decision_version,correction,reason,reviewer,created) VALUES(?,?,?,?,?,?,?)",
        )
        .run(
          project,
          finding,
          d.version,
          correction,
          redact(reason),
          redact(reviewer),
          now(),
        );
      this.audit(project, "human.correction", {
        finding,
        decision_version: d.version,
        correction,
        reason,
        reviewer,
      });
      return { recorded: true, requires_review: true };
    });
  }
}
