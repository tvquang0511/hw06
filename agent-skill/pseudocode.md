# AI-Driven API Test Generator — Design & Pseudocode

> The diagram is the student's own design work. Draw it yourself (draw.io / Excalidraw) from the
> component list below and save it as `agent-skill/architecture_diagram.png`. It must NOT be AI-generated.

## Design decisions (to reflect in your diagram)
| # | Component | Role | Why separate |
|---|-----------|------|--------------|
| 1 | Spec Extractor (deterministic, `extract_endpoint.js`) | Pulls endpoint, params, auth, SEC/FR rules | Removes LLM guessing about field names (audit found invented fields) |
| 2 | 4 Technique Generators (LLM, one prompt each) | Domain / State / Security / Schema | One generic prompt missed state & security cases |
| 3 | Self-Checker | Validates structure, drops duplicates, flags vague expected results | Audit found 29% of cases INCOMPLETE (vague "200 or 400") |
| 4 | Human Audit gate | VALID / INVALID / INCOMPLETE + add >=5 own cases | Required; AI missed cross-endpoint and multi-actor cases |
| 5 | Exporters | Markdown, Excel, Postman collection | Newman run produces real evidence |
| 6 | Audit Logger | Saves prompt/model/time/output | AI Audit Report |

Feedback loop: Newman failures -> human decides test bug vs SUT bug -> bug report.

## Pseudocode
```text
function GENERATE_TESTS(endpoint, spec, srs):
    ctx   <- EXTRACT(spec, srs, endpoint)            # params, auth, applicable FR/SEC, state machine
    cases <- []
    for technique in [DOMAIN, STATE, SECURITY, SCHEMA]:
        if technique == STATE and ctx.stateRules is empty: continue
        prompt <- BUILD_PROMPT(technique, ctx)       # includes concrete field names + SEC ids
        raw    <- LLM(prompt)
        LOG(prompt, raw)
        cases += PARSE_TABLE(raw)

    cases <- DEDUPLICATE(cases)
    for c in cases:
        if missing(c.input) or vague(c.expected) or no spec_ref(c):
            c.flag <- "NEEDS_REVIEW"
    ensure COUNT(cases) >= 35 else re-prompt weakest technique

    SAVE_MARKDOWN(cases)
    return cases                                     # NOT final: human audits next

function HUMAN_PIPELINE(cases):
    for c in cases: c.label <- human_label(c)        # VALID / INVALID / INCOMPLETE
    cases  <- FIX(cases)
    cases += human_added(>=5, focus = security + state)
    EXPORT_POSTMAN(cases); results <- NEWMAN(); REPORT_BUGS(results)
```
