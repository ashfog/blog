"""Bundle the repository skill or compare installed directories and ZIPs. No install or publish."""
import argparse
from pathlib import Path
import subprocess
import sys
from zipfile import ZIP_DEFLATED, BadZipFile, ZipFile, ZipInfo


SKILL = Path(__file__).resolve().parents[1] / "skills" / "ashfog-magazine"


def source_files():
    # Ignore build detritus and untracked local files. Stage new skill resources first.
    index = subprocess.check_output(["git", "ls-files", "-z", "--", "."], cwd=SKILL)
    files = {}
    for name in index.decode().split("\0"):
        if not name:
            continue
        path = SKILL / name
        if path.resolve() != path or not path.is_file():
            raise ValueError(f"Expected a regular skill file: {name}")
        files[f"{SKILL.name}/{name}"] = path.read_bytes()
    if f"{SKILL.name}/SKILL.md" not in files:
        raise ValueError("No tracked magazine skill in this checkout")
    return files


def compare(copy, source):
    if copy.is_dir():
        names = {f"{SKILL.name}/{p.relative_to(copy).as_posix()}": p
                 for p in copy.rglob("*") if p.is_file() or p.is_symlink()}
        changed = [k for k in source.keys() & names.keys()
                   if names[k].is_symlink() or source[k] != names[k].read_bytes()]
    else:
        with ZipFile(copy) as package:
            entries = [f.filename for f in package.infolist() if not f.is_dir()]
            if len(entries) != len(set(entries)):
                raise ValueError(f"Duplicate entries in {copy}")
            names = set(entries)
            changed = [k for k in source.keys() & names if package.getinfo(k).file_size != len(source[k])
                       or package.read(k) != source[k]]
    missing = sorted(source.keys() - set(names))
    extra = sorted(set(names) - source.keys())
    if missing or extra or changed:
        raise ValueError(f"{copy}: missing={missing}, extra={extra}, changed={sorted(changed)}")
    print(f"PASS {copy} ({len(source)} files)")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--output", type=Path, help="New ZIP path outside the skill directory")
    action.add_argument("--check", nargs="+", type=Path, help="Skill folders or ZIP files to compare")
    args = parser.parse_args()
    files = source_files()
    if args.output:
        if args.output.suffix.lower() != ".zip" or SKILL in args.output.resolve().parents:
            raise ValueError("Choose a .zip path outside the skill directory")
        with ZipFile(args.output, "x") as archive:
            for name, data in sorted(files.items()):
                entry = ZipInfo(name)
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
        compare(args.output, files)
    else:
        for copy in args.check:
            compare(copy, files)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, BadZipFile, subprocess.CalledProcessError) as exc:
        sys.exit(f"FAIL {exc}")
