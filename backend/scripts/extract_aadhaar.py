#!/usr/bin/env python3
"""extract_aadhaar.py
Usage:
  python extract_aadhaar.py /path/to/file.zip /out/dir [password]

This script extracts the first XML file found in the zip and attempts to parse it to confirm it's well-formed.
"""
import sys
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET


def main():
    if len(sys.argv) < 3:
        print("Usage: extract_aadhaar.py <zipfile> <outdir> [password]")
        sys.exit(2)
    zip_path = Path(sys.argv[1])
    out_dir = Path(sys.argv[2])
    pwd = sys.argv[3].encode('utf-8') if len(sys.argv) > 3 else None

    if not zip_path.exists():
        print('Zip file not found:', zip_path)
        sys.exit(1)
    out_dir.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(zip_path, 'r') as zf:
        namelist = zf.namelist()
        xml_names = [n for n in namelist if n.lower().endswith('.xml')]
        if not xml_names:
            print('No XML files found inside zip. Contents:')
            print('\n'.join(namelist))
            sys.exit(3)
        xml_name = xml_names[0]
        print('Extracting:', xml_name)
        try:
            if pwd:
                zf.extract(xml_name, path=out_dir, pwd=pwd)
            else:
                zf.extract(xml_name, path=out_dir)
        except RuntimeError as e:
            print('Extraction failed (possibly wrong password):', e)
            sys.exit(4)

    xml_path = out_dir / xml_name
    print('XML path:', xml_path)
    # Try parse
    try:
        tree = ET.parse(xml_path)
        root = tree.getroot()
        print('Parsed XML root:', root.tag)
    except Exception as e:
        print('XML parse failed:', e)
        sys.exit(5)

    print('Done.')

if __name__ == '__main__':
    main()
