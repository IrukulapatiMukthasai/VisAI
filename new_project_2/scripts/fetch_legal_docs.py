#!/usr/bin/env python3
"""Download and scrape official immigration policy manuals into a local legal_docs folder.

This script is designed for use with the VisAI project. It fetches direct PDF
resources (such as UKVI guidance) and scrapes HTML policy pages (such as USCIS,
IRCC, and Home Affairs) into plain text files that can be ingested into a vector
store for RAG.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path
from typing import Dict, Iterable, List

import requests
from bs4 import BeautifulSoup


DEFAULT_SOURCES: List[Dict[str, str]] = [
    {
        "country": "United States",
        "name": "USCIS_F1_Policy_Manual.txt",
        "type": "html",
        "url": "https://www.uscis.gov/policy-manual/volume-2-part-f",
    },
    {
        "country": "United Kingdom",
        "name": "UKVI_Student_Route_Guidance.pdf",
        "type": "pdf",
        "url": "https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/1185587/Student_route_caseworker_guidance.pdf",
    },
    {
        "country": "Canada",
        "name": "IRCC_Study_Permits.txt",
        "type": "html",
        "url": "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/temporary-residents/study-permits.html",
    },
    {
        "country": "Australia",
        "name": "Australia_Student_500_Guidance.txt",
        "type": "html",
        "url": "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500",
    },
]


def ensure_dir(path: Path) -> None:
    path.mkdir(parents=True, exist_ok=True)


def download_pdf(url: str, output_path: Path) -> bool:
    print(f"Downloading PDF: {output_path.name}...")
    try:
        response = requests.get(url, stream=True, timeout=30)
        response.raise_for_status()
        with output_path.open("wb") as file_handle:
            for chunk in response.iter_content(chunk_size=8192):
                if chunk:
                    file_handle.write(chunk)
        print(f"✅ Saved {output_path.name}")
        return True
    except requests.RequestException as exc:
        print(f"❌ Failed to download {output_path.name}: {exc}")
        return False


def clean_text(raw: str) -> str:
    text = re.sub(r"\r\n?", "\n", raw)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n[ \t]+", "\n", text)
    return text.strip()


def scrape_html_policy(url: str, output_path: Path) -> bool:
    print(f"Scraping HTML: {output_path.name}...")
    headers = {"User-Agent": "Mozilla/5.0"}
    try:
        response = requests.get(url, headers=headers, timeout=30)
        response.raise_for_status()
    except requests.RequestException as exc:
        print(f"❌ Failed to access {url}: {exc}")
        return False

    soup = BeautifulSoup(response.text, "html.parser")
    main_content = soup.find("main") or soup.find("article") or soup.find("body")

    if main_content is None:
        print(f"❌ Could not find main content for {output_path.name}")
        return False

    for unwanted in main_content.select("script, style, nav, header, footer, aside, form"):
        unwanted.decompose()

    text = main_content.get_text(separator="\n", strip=True)
    text = clean_text(text)

    if not text:
        print(f"❌ Scraped content is empty for {output_path.name}")
        return False

    output_path.write_text(text, encoding="utf-8")
    print(f"✅ Saved {output_path.name}")
    return True


def fetch_sources(output_dir: Path, selected_sources: Iterable[str] | None = None) -> List[str]:
    ensure_dir(output_dir)

    active_sources = list(DEFAULT_SOURCES)
    if selected_sources:
        allowed = set(selected_sources)
        active_sources = [source for source in active_sources if source["name"].lower() in {item.lower() for item in allowed}]

    results: List[str] = []
    for source in active_sources:
        file_path = output_dir / source["name"]
        if source["type"].lower() == "pdf":
            success = download_pdf(source["url"], file_path)
        else:
            success = scrape_html_policy(source["url"], file_path)

        if success:
            results.append(str(file_path))

    return results


def main() -> int:
    parser = argparse.ArgumentParser(description="Download official immigration policy documents for the vector store.")
    parser.add_argument(
        "--output-dir",
        default="legal_docs",
        help="Directory where downloaded files will be saved. Defaults to ./legal_docs.",
    )
    parser.add_argument(
        "--files",
        nargs="*",
        default=None,
        help="Optional subset of filenames to download (for example: USCIS_F1_Policy_Manual.txt UKVI_Student_Route_Guidance.pdf).",
    )
    args = parser.parse_args()

    output_dir = Path(args.output_dir).resolve()
    ensure_dir(output_dir)

    print("Initiating legal document pipeline...\n")
    fetched = fetch_sources(output_dir, selected_sources=args.files)

    if fetched:
        print(f"\n🎉 Download complete. {len(fetched)} file(s) saved in {output_dir}.")
        for item in fetched:
            print(f"- {item}")
    else:
        print("\nNo files were downloaded. Check the source URLs and network connectivity.")
        return 1

    return 0


if __name__ == "__main__":
    sys.exit(main())
