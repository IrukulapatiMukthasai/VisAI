# Legal Source Documents

This folder is populated by the policy download script in `scripts/fetch_legal_docs.py`.

The script fetches the official sources below and stores the related files locally so they can be ingested into your vector database for RAG and evidence-backed answers.

## Included sources

- USCIS Policy Manual: Volume 2, Part F — Students
- UKVI Student Route Caseworker Guidance (PDF)
- IRCC Study Permits operational guidance (HTML)
- Australian Home Affairs Student (Subclass 500) guidance (HTML)

## Typical usage

```bash
python scripts/fetch_legal_docs.py
```

This writes output files into the current `legal_docs` folder, ready to be chunked and embedded into a local or remote vector store.
