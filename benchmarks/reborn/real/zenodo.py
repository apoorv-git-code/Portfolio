"""Compare the three local files with Zenodo's own MD5 metadata online."""
import hashlib
import json
from pathlib import Path
import sys
from urllib.request import urlopen

from audit import SHA256, verify


def check(folder):
    verify(folder)
    with urlopen("https://zenodo.org/api/records/21390581", timeout=30) as stream:
        record = json.load(stream)
    if str(record["id"]) != "21390581":
        raise ValueError("Unexpected record")
    published = {entry["key"]: entry["checksum"] for entry in record["files"]}
    for name in SHA256:
        with (folder / name).open("rb") as stream:
            actual = "md5:" + hashlib.file_digest(stream, "md5").hexdigest()
        if published[name] != actual:
            raise ValueError(f"Publisher checksum mismatch for {name}")
        print(name, actual, "matches Zenodo")


if __name__ == "__main__":
    check(Path(sys.argv[1]))
