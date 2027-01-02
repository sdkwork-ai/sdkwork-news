# SDKWork News Agent Skills

Repository-wide agent skills for `sdkwork-news` live under `skills/<skill-name>/`. Each follows
`../sdkwork-specs/AGENT_SKILLS_SPEC.md` and, when executable, `../sdkwork-specs/SKILL_CAPABILITY_PROTOCOL_SPEC.md`.

| Skill | Use when | Path |
| --- | --- | --- |
| `news-management` | Use when the user asks to search, collect, read, summarize, follow, favorite, comment on, report, or otherwise manage news in SDKWork News, or to persist selected news into a knowledge-base news space or explicitly skip persistence; covers the single news-domain lifecycle from discovery through engagement and optional knowledge-base archival. | `news-management/SKILL.md` |

Verify from the repository root:

```bash
node ../sdkwork-specs/tools/check-agent-skills.mjs --root .
node --test tests/news-management.test.mjs
```
