#!/usr/bin/env python3
"""Generate data/admin.js (PBKDF2-SHA256 salted hash). Usage: make_admin.py [passphrase]
If no passphrase is given a random one is generated and printed once."""
import hashlib, os, secrets, sys
words = "amber anchor aspen birch cedar cobalt comet coral dune ember fjord glacier harbor indigo jasper lantern maple meadow nectar orchid pebble quartz raven saffron tundra velvet willow zephyr".split()
pw = sys.argv[1] if len(sys.argv) > 1 else "-".join(secrets.choice(words) for _ in range(4)) + "-" + str(secrets.randbelow(900) + 100)
salt = os.urandom(16); it = 250000
h = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, it, 32)
out = os.path.join(os.path.dirname(__file__), "..", "data", "admin.js")
open(out, "w").write("/* Creator lock. Hash only, never the password. */\nwindow.DNY = window.DNY || {};\nDNY.admin = { salt: '%s', iter: %d, hash: '%s' };\n" % (salt.hex(), it, h.hex()))
print("PASSPHRASE:", pw)
