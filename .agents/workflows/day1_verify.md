# Day 1 Verification Workflow

## Objective
Validate that all synthetic case documents and ground truth `answer_key.json` comply with project specifications.

## Execution
Run the verification script:
```powershell
python tests/verify_answer_key.py
```

## Checklist
- [x] 12 synthetic case PDFs in `data/raw/`
- [x] 3 target individuals: Arthur Finch, Elena Rostova, Marcus Vance
- [x] 2 target phone numbers: +1-555-0143, +1-555-0198
- [x] 3-week timeline: 2024-10-10 to 2024-10-31
- [x] 4 planted contradictions: Date, Alibi, Amount, Statement/Other
- [x] Pydantic AnswerKey validation
- [x] Verbatim citation search across all raw PDFs
