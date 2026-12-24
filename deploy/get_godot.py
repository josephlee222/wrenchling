"""Gets the Godot program for this computer and the one export template that the website needs. Used by deploy/godot.Dockerfile.

    python3 get_godot.py <folder for the program> <folder for the templates>

All templates together are 1.3 GB. A zip file has its list at the end, so this reads the list and then only the 10 MB it wants.
For a newer Godot: change VERSION and the sums. SHA512-SUMS.txt of the release has the first two; the last is `sha256sum` of the template.
"""
import hashlib, io, os, platform, sys, urllib.request, zipfile

VERSION = "4.8-stable"
SITE = f"https://github.com/godotengine/godot/releases/download/{VERSION}/"
PROGRAMS = {  # SHA-512 of the zip for each kind of computer
    "x86_64": "3b56f9fe8f0ea24c9af9ed820d6f7897664aef4aa0fba5fa8cfc2ed6022782bba1a7a1ca69b940e680b0e942b3e154c651db1609c9eb9c96f31f2fad8352193b",
    "arm64": "c137be7214ece88592209cb92d9b6e23c841941a2ddd919469232cff6acd284d9122cdec958bc791277da62b0520d828c370894601cbffc087054bcfa90a289c",
}
TEMPLATE, TEMPLATE_SHA256 = "web_nothreads_release.zip", "db4f4b1b66353f7e33e0f190dc2e608e50970a1995e8ad9628e8d2852e57105a"


def get(url, part=None):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"Range": f"bytes={part}"} if part else {}), timeout=120)


def must_be(data, kind, want, what):
    if hashlib.new(kind, data).hexdigest() != want:
        sys.exit(f"{what} is not the file it should be")


class Remote(io.RawIOBase):
    """A file on a website, read piece by piece."""

    def __init__(self, url):
        r = get(url, "0-0")
        self.url, self.at, self.size = r.url, 0, int(r.headers["Content-Range"].split("/")[1])

    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.at

    def seek(self, to, how=0):
        self.at = to + (0, self.at, self.size)[how]
        return self.at

    def readinto(self, into):
        n = min(len(into), self.size - self.at)
        if n <= 0: return 0
        data = get(self.url, f"{self.at}-{self.at + n - 1}").read()
        into[:len(data)] = data
        self.at += len(data)
        return len(data)


def main(programs, templates):
    kind = {"x86_64": "x86_64", "amd64": "x86_64", "aarch64": "arm64", "arm64": "arm64"}[platform.machine().lower()]
    name = f"Godot_v{VERSION}_linux.{kind}"
    data = get(f"{SITE}{name}.zip").read()
    must_be(data, "sha512", PROGRAMS[kind], name)
    os.makedirs(programs, exist_ok=True)
    with open(os.path.join(programs, "godot"), "wb") as f: f.write(zipfile.ZipFile(io.BytesIO(data)).read(name))
    os.chmod(os.path.join(programs, "godot"), 0o755)

    data = zipfile.ZipFile(io.BufferedReader(Remote(f"{SITE}Godot_v{VERSION}_export_templates.tpz"), 1 << 20)).read(f"templates/{TEMPLATE}")
    must_be(data, "sha256", TEMPLATE_SHA256, TEMPLATE)
    folder = os.path.join(templates, VERSION.replace("-", "."))
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, TEMPLATE), "wb") as f: f.write(data)


main(*sys.argv[1:])
