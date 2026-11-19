# Changelog

All notable changes to the Verity project will be documented in this file.

## [0.1.0] - 2026-11-19 (Day 1: Scope Lock & Synthetic Dataset)
### Added
- Project skeleton and directory contract.
- Rulebook adherence guidelines and frozen schema specifications.
- 12 synthetic case documents covering *The Blackwood Heist* with planted entities, events, and contradictions.
- Ground-truth `data/answer_key.json`.
- Verification test `tests/verify_answer_key.py` ensuring all planted data points are findable verbatim in the raw PDFs.
