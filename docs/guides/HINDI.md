# हिंदी में शुरुआत: Sentinel Memory MCP

[मुख्य README](../../README.md) · [Antigravity](ANTIGRAVITY.md) · [Codex](CODEX.md)

Sentinel आपके authorized security assessment की structured memory रखता है: क्या test हुआ, कौन-सा evidence मिला, कौन-सी बात अभी hypothesis है और आगे क्या करना है। यह अपने-आप इंटरनेट पर attack करने वाला bot नहीं है।

## 1. Install करें

Git और Node.js 24.14+ चाहिए:

```powershell
git clone https://github.com/vikrant-project/sentinel-memory-mcp.git
cd sentinel-memory-mcp
npm ci
npm test
npm run configure
```

## 2. Antigravity में जोड़ें

इस folder को workspace की तरह खोलें। MCP Servers में refresh करें। `sentinel-memory` और `project_resume` दिखना चाहिए। `.agents/mcp_config.json` आपकी machine के सही paths के साथ अपने-आप बनता है।

## 3. Codex में जोड़ें

अपनी checkout का absolute path लगाएँ:

```powershell
codex mcp add sentinel-memory -- node C:\hunting-mcp\dist\src\mcp\server.js
codex mcp list
```

अगर आपने दूसरा folder चुना है, path बदलें। Generated `examples/codex.local.toml` भी इस्तेमाल कर सकते हैं।

## 4. सुरक्षित demo चलाएँ

```powershell
npm run demo
```

यह केवल local lab और synthetic accounts इस्तेमाल करता है। किसी real website पर request नहीं भेजता।

## 5. सही workflow

1. `project_open` से project बनाएँ।
2. Owner की वास्तविक permission लेकर scope दर्ज करें।
3. Controlled accounts और expected behavior तय करें।
4. Evidence सुरक्षित रखें; secrets upload न करें।
5. False-positive conditions check करके triage करें।
6. Task और next actions save करें। अगली session में `project_resume` पूछें।

Local AI models optional हैं और अभी default में बंद हैं, क्योंकि benchmark में reliable structured output नहीं मिला। Core memory, scope, triage और reports model के बिना काम करते हैं।

यह early-stage project है। Synthetic tests अच्छे होने का मतलब हर real target पर सही result की guarantee नहीं है। [सीमाएँ](../LIMITATIONS.md) और [hosting guide](HOSTING.md) पढ़ें।
