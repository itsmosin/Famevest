#!/usr/bin/env python3
"""Pre-render the Famevest Events directory from data/events.json.

Usage:
  python3 tools/build_events.py                 # production: clean URLs (/events/slug)
  python3 tools/build_events.py --preview DIR   # file-relative links for static previews

Publishing gate (see data/README.md):
  public  = publish_action == "Publish" AND verification.status == "verified"
  review  = everything else that is not "Internal only" -> data/review-queue.json (never rendered)
Event JSON-LD is emitted only for verified, in-person events with a verified venue name
and full postal address (Google Event requirements). Landing pages are indexed only when
they list at least MIN_INDEX events; thinner pages are noindex,follow and left out of the sitemap.
"""
import json, sys, pathlib, html, datetime, re, shutil
import social
from collections import Counter, defaultdict

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://famevest.com"          # confirm the production domain before launch
BRAND, NEWSLETTER = "Famevest", "Famevest Weekly"
MIN_INDEX = 3
YEAR = 2027
FORM_ENDPOINT = ""                     # e.g. a Formspree/HubSpot endpoint for event submissions
BUILD_DATE = datetime.date.today().isoformat()

E = lambda s: html.escape(str(s if s is not None else ""), quote=True)
def slugify(s):
    import unicodedata
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower().replace("&", "").replace("/", " ")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")
D = lambda s: datetime.date.fromisoformat(s)
def fmt(d, long=False):
    d = D(d) if isinstance(d, str) else d
    return d.strftime("%A, %-d %B %Y") if long else d.strftime("%-d %b %Y")
MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"]
COUNTRY_CODE = {"United States":"US","United Kingdom":"GB","Australia":"AU","United Arab Emirates":"AE","South Africa":"ZA","Brazil":"BR","Germany":"DE","Italy":"IT","France":"FR","Türkiye":"TR","Singapore":"SG","New Zealand":"NZ","Japan":"JP","India":"IN","Spain":"ES","Mexico":"MX","Netherlands":"NL","Ireland":"IE","Qatar":"QA"}

class Site:
    def __init__(self, preview=None):
        self.preview = preview
        self.out = pathlib.Path(preview) if preview else ROOT / "public"
    # path: "events/slug" (no leading/trailing slash); "" = site root
    def href(self, frm, to, frag=""):
        if not self.preview:
            return ("/" + to if to else "/") + frag
        depth = len(frm.split("/")) if frm else 0
        up = "../" * depth
        target = (to + "/index.html") if to else "index.html"
        return up + target + frag
    def canon(self, path): return SITE + ("/" + path if path else "/")
    def write(self, path, text):
        p = self.out / path / "index.html" if not path.endswith((".xml", ".txt", ".ics", ".css", ".js", ".json")) else self.out / path
        p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text)

def load():
    data = json.loads((ROOT / "data/events.json").read_text())
    pub, review, internal = [], [], []
    for e in data["events"]:
        v = e.get("verification") or {}
        if e["publish_action"] == "Internal only": internal.append(e)
        elif e["publish_action"] == "Publish" and v.get("status") == "verified": pub.append(e)
        else: review.append(e)
    pub.sort(key=lambda e: (e["start_date"], e["event_name"]))
    for e in pub:
        e["path"] = e["page_path"].strip("/")
        e["region_slug"] = slugify(e["region"]); e["country_slug"] = slugify(e["country"]); e["category_slug"] = slugify(e["category"])
        v = e["verification"]; e["venue_show"] = v.get("venue_verified"); e["addr"] = v.get("address")
        e["jsonld"] = bool(e["addr"] and e["venue_show"] and e["region"] != "Online")
        e["where"] = ", ".join(x for x in [e["city"], e["country"]] if x)
    return data, pub, review, internal

# ---------------------------------------------------------------- shared chrome
WORDMARK = '<svg class="wm" viewBox="0 0 1767 326" height="24" style="height:24px;width:auto" role="img" aria-label="Famevest"><path fill="currentColor" fill-rule="evenodd" d="M1713 234 L1698 240 L1694 243 L1685 253 L1681 261 L1680 267 L1679 268 L1679 286 L1685 300 L1691 308 L1697 313 L1704 317 L1706 317 L1709 319 L1712 319 L1713 320 L1729 320 L1730 319 L1733 319 L1743 315 L1753 308 L1753 307 L1758 302 L1764 290 L1765 281 L1766 280 L1766 271 L1765 270 L1765 266 L1761 256 L1757 250 L1749 242 L1738 236 L1732 235 L1731 234ZM946 110 L947 115 L952 124 L952 126 L957 136 L959 143 L964 152 L965 157 L967 160 L969 167 L972 172 L974 179 L980 191 L980 193 L986 206 L987 211 L991 218 L991 220 L997 232 L997 234 L999 237 L999 239 L1001 242 L1001 244 L1003 247 L1005 254 L1012 268 L1015 278 L1020 288 L1022 295 L1025 300 L1025 302 L1027 305 L1027 307 L1029 310 L1031 317 L1080 317 L1081 313 L1083 310 L1083 308 L1086 303 L1088 296 L1091 291 L1091 289 L1095 281 L1095 279 L1104 260 L1106 253 L1112 241 L1114 234 L1118 227 L1118 225 L1120 222 L1122 215 L1125 210 L1127 203 L1132 194 L1135 184 L1139 177 L1140 172 L1145 163 L1147 156 L1151 149 L1153 142 L1160 128 L1160 126 L1163 121 L1163 119 L1166 114 L1167 110 L1112 110 L1111 111 L1058 241 L1057 241 L1055 238 L1055 236 L1051 228 L1050 223 L1048 220 L1047 215 L1045 212 L1045 210 L1043 207 L1043 205 L1037 192 L1036 187 L1034 184 L1033 179 L1030 174 L1029 169 L1026 164 L1026 162 L1022 154 L1022 152 L1017 141 L1016 136 L1014 133 L1014 131 L1012 128 L1010 121 L1007 116 L1006 111 L1005 110ZM1435 105 L1434 106 L1422 107 L1421 108 L1418 108 L1417 109 L1406 112 L1390 121 L1378 133 L1371 145 L1371 147 L1368 154 L1367 166 L1366 167 L1367 182 L1368 183 L1368 186 L1369 187 L1370 192 L1372 195 L1372 197 L1379 207 L1385 213 L1394 219 L1409 226 L1411 226 L1418 229 L1425 230 L1429 232 L1432 232 L1433 233 L1448 236 L1452 238 L1455 238 L1466 243 L1470 246 L1474 251 L1474 253 L1475 254 L1475 263 L1474 264 L1474 266 L1466 275 L1460 278 L1453 279 L1452 280 L1437 280 L1436 279 L1432 279 L1431 278 L1426 277 L1419 273 L1410 264 L1406 258 L1404 253 L1402 253 L1394 257 L1392 259 L1379 265 L1377 267 L1366 272 L1364 274 L1361 275 L1361 277 L1370 293 L1382 305 L1390 311 L1402 317 L1404 317 L1411 320 L1418 321 L1419 322 L1434 323 L1435 324 L1453 324 L1454 323 L1461 323 L1462 322 L1471 321 L1472 320 L1475 320 L1476 319 L1484 317 L1498 310 L1504 306 L1514 296 L1522 284 L1522 282 L1525 276 L1526 269 L1527 268 L1528 249 L1527 248 L1526 239 L1520 225 L1515 218 L1507 210 L1501 206 L1484 198 L1482 198 L1478 196 L1475 196 L1471 194 L1468 194 L1467 193 L1464 193 L1463 192 L1460 192 L1459 191 L1456 191 L1455 190 L1440 187 L1434 184 L1432 184 L1426 181 L1419 173 L1419 171 L1418 170 L1418 164 L1419 163 L1420 158 L1427 151 L1435 148 L1452 148 L1462 152 L1469 158 L1475 169 L1477 169 L1492 161 L1494 161 L1500 158 L1502 156 L1517 149 L1517 147 L1514 142 L1513 138 L1507 130 L1496 120 L1490 117 L1488 115 L1484 113 L1482 113 L1479 111 L1477 111 L1473 109 L1470 109 L1466 107 L1462 107 L1461 106 L1453 106 L1452 105ZM1246 105 L1245 106 L1237 106 L1236 107 L1232 107 L1231 108 L1224 109 L1223 110 L1212 113 L1196 121 L1184 130 L1171 143 L1163 154 L1159 163 L1157 165 L1154 171 L1154 173 L1149 186 L1148 193 L1147 194 L1145 220 L1146 221 L1146 235 L1147 236 L1147 241 L1148 242 L1149 249 L1150 250 L1152 258 L1154 261 L1154 263 L1156 265 L1156 267 L1160 273 L1162 278 L1177 296 L1178 296 L1184 302 L1195 310 L1214 319 L1224 321 L1225 322 L1228 322 L1229 323 L1234 323 L1235 324 L1259 325 L1260 324 L1275 323 L1276 322 L1279 322 L1280 321 L1283 321 L1284 320 L1289 319 L1292 317 L1297 316 L1317 305 L1328 295 L1329 295 L1329 294 L1332 292 L1332 291 L1338 285 L1340 281 L1347 272 L1353 260 L1353 258 L1352 257 L1337 254 L1333 252 L1330 252 L1323 249 L1320 249 L1319 248 L1316 248 L1311 246 L1306 246 L1301 255 L1287 268 L1271 275 L1261 276 L1260 277 L1246 277 L1245 276 L1241 276 L1240 275 L1232 273 L1224 269 L1217 264 L1212 259 L1207 252 L1205 248 L1205 245 L1209 243 L1224 240 L1228 238 L1231 238 L1232 237 L1239 236 L1243 234 L1258 231 L1262 229 L1266 229 L1270 227 L1273 227 L1274 226 L1281 225 L1285 223 L1296 221 L1297 220 L1307 218 L1311 216 L1314 216 L1315 215 L1318 215 L1319 214 L1334 211 L1341 208 L1356 205 L1357 203 L1356 202 L1356 195 L1355 194 L1355 190 L1354 189 L1353 181 L1352 180 L1349 169 L1342 155 L1340 153 L1335 144 L1328 137 L1328 136 L1327 136 L1319 128 L1306 119 L1298 115 L1296 115 L1291 112 L1289 112 L1282 109 L1279 109 L1274 107 L1270 107 L1269 106 L1261 106 L1260 105ZM1295 177 L1295 180 L1289 183 L1274 186 L1270 188 L1267 188 L1266 189 L1263 189 L1262 190 L1259 190 L1258 191 L1255 191 L1254 192 L1243 194 L1239 196 L1236 196 L1235 197 L1232 197 L1227 199 L1223 199 L1222 200 L1219 200 L1218 201 L1215 201 L1214 202 L1211 202 L1210 203 L1207 203 L1202 205 L1199 205 L1198 204 L1198 202 L1199 201 L1199 196 L1200 195 L1200 192 L1201 191 L1202 186 L1210 173 L1217 166 L1226 160 L1239 155 L1243 155 L1244 154 L1262 154 L1263 155 L1267 155 L1268 156 L1273 157 L1283 163 L1292 172ZM854 105 L853 106 L843 106 L842 107 L838 107 L837 108 L826 110 L820 113 L818 113 L813 116 L811 116 L796 125 L779 140 L779 141 L769 153 L767 158 L765 160 L760 170 L760 172 L756 182 L756 185 L754 190 L754 194 L753 195 L753 201 L752 202 L752 231 L753 232 L753 238 L754 239 L754 243 L755 244 L756 251 L757 252 L758 257 L760 260 L760 262 L766 274 L779 292 L780 292 L790 302 L803 311 L813 316 L815 316 L818 318 L820 318 L830 322 L840 323 L841 324 L848 324 L849 325 L864 325 L865 324 L875 324 L876 323 L881 323 L882 322 L889 321 L890 320 L901 317 L917 309 L923 305 L932 297 L933 297 L947 282 L955 270 L959 262 L960 258 L958 258 L951 255 L940 253 L933 250 L930 250 L929 249 L926 249 L925 248 L922 248 L917 246 L913 246 L905 258 L900 263 L890 270 L886 272 L884 272 L877 275 L870 276 L869 277 L853 277 L852 276 L848 276 L847 275 L844 275 L843 274 L838 273 L827 267 L813 252 L811 248 L811 245 L812 244 L822 242 L826 240 L837 238 L838 237 L848 235 L849 234 L853 234 L854 233 L864 231 L868 229 L876 228 L880 226 L887 225 L891 223 L894 223 L898 221 L905 220 L909 218 L912 218 L913 217 L920 216 L924 214 L927 214 L928 213 L943 210 L950 207 L957 206 L962 204 L962 197 L961 196 L961 191 L960 190 L958 179 L957 178 L956 173 L954 170 L954 168 L952 165 L952 163 L948 155 L937 140 L928 131 L927 131 L915 121 L910 119 L908 117 L906 117 L894 111 L884 109 L883 108 L880 108 L879 107 L874 107 L873 106ZM901 178 L901 180 L898 182 L890 183 L886 185 L883 185 L878 187 L874 187 L873 188 L863 190 L862 191 L858 191 L854 193 L843 195 L836 198 L828 199 L824 201 L821 201 L820 202 L817 202 L816 203 L813 203 L808 205 L805 205 L804 204 L805 195 L806 194 L807 188 L814 175 L824 165 L833 159 L843 155 L847 155 L848 154 L868 154 L869 155 L876 156 L886 161 L890 165 L891 165 L897 171ZM447 111 L447 114 L446 115 L446 214 L447 215 L447 227 L446 228 L446 317 L500 317 L500 186 L506 172 L514 164 L520 160 L522 160 L526 158 L532 158 L533 157 L543 158 L550 161 L554 164 L560 171 L564 181 L564 185 L565 186 L565 317 L619 317 L619 190 L620 189 L620 184 L621 183 L621 180 L625 172 L634 163 L642 159 L645 159 L646 158 L662 158 L671 162 L675 165 L680 171 L684 180 L684 184 L685 185 L685 317 L728 317 L729 318 L739 317 L739 168 L738 167 L738 162 L737 161 L736 154 L730 139 L724 130 L711 118 L696 110 L694 110 L687 107 L676 106 L675 105 L660 105 L659 106 L654 106 L653 107 L649 107 L648 108 L642 109 L626 117 L620 121 L611 130 L611 131 L606 136 L605 136 L599 127 L591 119 L582 114 L580 112 L578 112 L573 109 L567 108 L563 106 L557 106 L556 105 L544 105 L543 106 L537 106 L536 107 L533 107 L532 108 L527 109 L524 111 L520 112 L514 117 L510 119 L500 129 L499 128 L499 124 L498 123 L498 111ZM225 138 L225 139 L213 153 L201 177 L201 180 L200 181 L198 191 L197 192 L196 205 L195 206 L195 227 L196 228 L197 242 L198 243 L198 246 L199 247 L199 250 L200 251 L202 259 L214 281 L222 290 L222 291 L229 298 L247 311 L255 315 L257 315 L262 318 L264 318 L268 320 L271 320 L275 322 L278 322 L279 323 L295 324 L296 325 L304 325 L305 324 L319 323 L320 322 L323 322 L324 321 L330 320 L333 318 L338 317 L354 308 L370 293 L372 294 L372 317 L425 317 L425 111 L373 111 L372 112 L372 134 L370 135 L355 121 L336 111 L334 111 L327 108 L324 108 L319 106 L313 106 L312 105 L292 105 L291 106 L280 107 L279 108 L276 108 L272 110 L269 110 L268 111 L263 112 L249 119 L240 125ZM322 155 L323 156 L326 156 L327 157 L335 159 L348 167 L356 175 L359 181 L361 183 L366 195 L367 205 L368 206 L367 222 L366 223 L365 230 L361 240 L359 242 L354 251 L345 260 L335 267 L322 272 L317 272 L316 273 L298 273 L297 272 L289 271 L286 269 L284 269 L271 261 L265 255 L259 247 L254 237 L254 235 L252 231 L252 228 L251 227 L251 205 L252 204 L252 200 L253 199 L255 191 L259 183 L265 175 L271 169 L279 163 L289 158 L291 158 L295 156 L298 156 L299 155 L309 155 L310 154ZM1605 36 L1604 37 L1599 37 L1598 38 L1589 39 L1584 41 L1580 41 L1575 43 L1571 43 L1570 44 L1566 44 L1565 45 L1554 47 L1554 51 L1553 52 L1553 69 L1554 70 L1554 79 L1553 80 L1553 82 L1554 83 L1553 107 L1551 109 L1527 109 L1527 157 L1549 157 L1553 159 L1553 195 L1554 196 L1554 203 L1553 204 L1553 216 L1554 217 L1554 225 L1553 226 L1553 255 L1554 256 L1554 265 L1555 266 L1556 275 L1557 276 L1559 284 L1564 294 L1575 307 L1582 312 L1594 318 L1596 318 L1600 320 L1603 320 L1604 321 L1616 322 L1617 323 L1637 322 L1638 321 L1642 321 L1643 320 L1650 319 L1651 318 L1659 316 L1661 314 L1660 313 L1661 311 L1661 266 L1660 265 L1660 262 L1652 265 L1649 265 L1644 267 L1640 267 L1639 268 L1627 267 L1620 264 L1613 257 L1610 251 L1610 247 L1609 246 L1609 159 L1612 157 L1663 157 L1663 109 L1651 109 L1650 108 L1615 109 L1614 108 L1610 108 L1609 107 L1609 39 L1608 38 L1608 36ZM238 0 L227 0 L226 1 L220 1 L219 0 L209 0 L208 1 L206 0 L179 0 L178 1 L170 1 L169 0 L166 0 L165 1 L148 1 L147 0 L82 0 L81 1 L77 1 L76 0 L69 0 L68 1 L1 0 L0 1 L0 317 L54 317 L55 318 L56 317 L65 317 L65 185 L66 184 L169 184 L170 183 L180 183 L180 124 L67 124 L65 122 L65 62 L67 60 L239 60 L239 1Z"/></svg>'
FAVICON = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20494%20494%22%3E%3Crect%20width%3D%22494%22%20height%3D%22494%22%20rx%3D%22109%22%20fill%3D%22%23002581%22/%3E%3Cpath%20transform%3D%22translate%2870%2084%29%22%20fill%3D%22%23E7E1D7%22%20d%3D%22M300%20234%20L285%20240%20L281%20243%20L272%20253%20L268%20261%20L267%20267%20L266%20268%20L266%20286%20L272%20300%20L278%20308%20L284%20313%20L291%20317%20L293%20317%20L296%20319%20L299%20319%20L300%20320%20L316%20320%20L317%20319%20L320%20319%20L330%20315%20L340%20308%20L340%20307%20L345%20302%20L351%20290%20L352%20281%20L353%20280%20L353%20271%20L352%20270%20L352%20266%20L348%20256%20L344%20250%20L336%20242%20L325%20236%20L319%20235%20L318%20234ZM243%20123%20L236%20128%20L225%20138%20L225%20139%20L215%20150%20L212%20156%20L210%20158%20L201%20177%20L201%20180%20L200%20181%20L198%20191%20L197%20192%20L196%20205%20L195%20206%20L195%20227%20L196%20228%20L196%20236%20L197%20237%20L197%20242%20L198%20243%20L198%20246%20L199%20247%20L199%20250%20L200%20251%20L202%20259%20L212%20278%20L217%20285%20L222%20290%20L222%20291%20L235%20303%20L243%20308ZM238%200%20L227%200%20L226%201%20L220%201%20L219%200%20L209%200%20L208%201%20L206%200%20L179%200%20L178%201%20L170%201%20L169%200%20L166%200%20L165%201%20L148%201%20L147%200%20L82%200%20L81%201%20L77%201%20L76%200%20L69%200%20L68%201%20L1%200%20L0%201%20L0%20317%20L54%20317%20L55%20318%20L56%20317%20L65%20317%20L65%20185%20L66%20184%20L169%20184%20L170%20183%20L180%20183%20L180%20124%20L67%20124%20L65%20122%20L65%2062%20L67%2060%20L239%2060%20L239%201Z%22/%3E%3C/svg%3E'
LOGO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M4 18 10 11l4 4 6-9"/><path d="M15 6h5v5"/></svg>'
def asset(S, path, f):
    return S.href(path, "assets/" + f).replace("/index.html", "") if S.preview else "/assets/" + f

def edbar(S, path):
    try:
        a = json.loads((ROOT / "data/index-profiles.json").read_text())["activity"][0]
        u = S.href(path, "", "#" + ("company-" if a["about"] == "Business" else "creator-") + a["ref"])
        latest = f'<a class="edl" href="{u}"><b>Latest</b> {E(a["name"])}: {E(a["sum"])}</a>'
    except Exception: latest = '<span class="edl"></span>'
    return f'<div class="edbar"><div class="wrap"><span id="eddate"></span>{latest}<a class="edn" href="{S.href(path, "", "#newsletter")}">{NEWSLETTER}, free every Monday</a></div></div>'

TAB_ICONS = {"index": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 20V10M10 20V4M16 20v-7M22 20H2\"/></svg>", "stories": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 4h11a2 2 0 0 1 2 2v13a1 1 0 0 0 2 0V8\"/><path d=\"M5 4a1 1 0 0 0-1 1v13a2 2 0 0 0 2 2h13\"/><path d=\"M8 8h6M8 12h6M8 16h3\"/></svg>", "tools": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2.5\"/><path d=\"M8.5 7h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h3.5\"/></svg>", "events": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15.5\" rx=\"2.5\"/><path d=\"M3.5 10h17M8 3v4M16 3v4\"/></svg>"}
def tabbar(S, path, active):
    items = [("index", "Index", S.href(path, "")), ("stories", "Stories", S.href(path, "stories")), ("tools", "Tools", S.href(path, "", "#tools")), ("events", "Events", S.href(path, "events"))]
    return "".join(f'<a class="tb{" active" if k == active else ""}" href="{h}"{' aria-current="page"' if k == active else ""}>{TAB_ICONS[k]}<span>{t}</span></a>' for k, t, h in items)

def head(S, path, title, desc, robots="index,follow", jsonld=(), keywords=None, og_type="website", active="events", og_image=None, extra="", css_extra=()):
    css = asset(S, path, "events.css")
    ld = "".join(f'<script type="application/ld+json">{json.dumps(j, ensure_ascii=False)}</script>' for j in jsonld)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="robots" content="{robots}">
{f'<meta name="keywords" content="{E(keywords)}">' if keywords else ''}
<link rel="canonical" href="{S.canon(path)}">
<meta property="og:site_name" content="{BRAND}">
<meta property="og:type" content="{og_type}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{S.canon(path)}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:image" content="{og_image or SITE + '/assets/famevest-og.png'}"><meta name="twitter:image" content="{og_image or SITE + '/assets/famevest-og.png'}">
{extra}
<link rel="icon" href="{FAVICON}"><meta name="theme-color" content="#002581">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{css}">
{"".join(f'<link rel="stylesheet" href="{asset(S, path, c)}">' for c in css_extra)}
{ld}
</head>
<body>
<header class="top"><div class="wrap nav">
  <a class="brand" href="{S.href(path, '')}" aria-label="Famevest home">{WORDMARK}</a>
  <nav class="navlinks" id="navlinks" aria-label="Main">
    <a href="{S.href(path, '')}">Index</a><a {'class="active" aria-current="page" ' if active=="stories" else ''}href="{S.href(path, 'stories')}">Stories</a><a href="{S.href(path, '', '#tools')}">Tools</a><a {'class="active" aria-current="page" ' if active=="events" else ''}href="{S.href(path, 'events')}">Events</a>
    <div class="mx"><div class="mx-links"><a href="{S.href(path, '', '#methodology')}">How the Index works</a><a href="{S.href(path, '', '#contact')}">Submit a company</a><a href="{S.href(path, 'events/submit')}">Submit an event</a><a href="{S.href(path, '', '#about')}">About</a><a href="{S.href(path, '', '#contact')}">Contact &amp; partnerships</a></div><div class="mx-cta"><a class="btn btn-dark mx-sub" href="{S.href(path, '', '#newsletter')}">Subscribe free</a><p>Free, every Monday. Unsubscribe at any time.</p></div></div>
  </nav>
  <div class="nav-right"><a class="gsearch" href="{S.href(path, '', '#search')}" aria-label="Search creators or companies"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></a><a class="btn btn-dark" href="{S.href(path, '', '#newsletter')}">Subscribe free</a><button class="menu-btn" id="menuBtn" aria-label="Menu" aria-expanded="false"><svg class="ic-m" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h18M3 12h18M3 17h18"/></svg><svg class="ic-x" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
</div></header>
<nav class="tabbar" aria-label="Sections">{tabbar(S, path, active)}</nav>
<main>"""

def foot(S, path, scripts=""):
    js = S.href(path, "assets/events.js").replace("/index.html", "") if S.preview else "/assets/events.js"
    return f"""</main>
<footer><div class="wrap">
  <div class="fgrid">
    <div><div class="brand">{WORDMARK.replace('height="24"', 'height="22"').replace('height:24px', 'height:22px')}</div><p style="max-width:320px;margin:12px 0 0">The business behind fame. Independent coverage of the companies creators build, own and invest in.</p></div>
    <div><h4>Famevest</h4><a href="{S.href(path,'','#newsletter')}">Newsletter</a><a href="{S.href(path,'','#about')}">About</a><a href="{S.href(path,'','#methodology')}">Methodology</a><a href="{S.href(path,'','#contact')}">Contact &amp; partnerships</a><a href="{S.href(path,'','#privacy')}">Privacy &amp; Terms</a></div>
    <div><h4>Contribute</h4><a href="{S.href(path,'','#contact')}">Submit a company</a><a href="{S.href(path,'','#contact')}">Suggest an edit</a><a href="{S.href(path,'events/submit')}">Submit an event</a><a href="{S.href(path,'','#contact')}">Submit a story</a></div>
    <div><h4>Explore</h4><a href="{S.href(path,'')}">Creators</a><a href="{S.href(path,'','#companies')}">Companies</a><a href="{S.href(path,'stories')}">Stories</a><a href="{S.href(path,'','#tools')}">Tools</a><a href="{S.href(path,'events')}">Events</a></div>
  </div>
  {social.html_icons()}
  <div class="fbottom"><span>© 2026 Famevest, a media business of Gaply. Sponsorships are always labelled.</span><a href="{S.href(path,'','#gaply')}">Build with Gaply →</a></div>
</div></footer>
{scripts}<script src="{js}" defer></script>
</body></html>"""

def crumbs(S, path, items):
    vis = " <span aria-hidden=\"true\">/</span> ".join(
        (f'<a href="{S.href(path, p)}">{E(n)}</a>' if p is not None and i < len(items) - 1 else f'<span aria-current="page">{E(n)}</span>')
        for i, (n, p) in enumerate(items))
    ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, **({"item": S.canon(p)} if p is not None else {})} for i, (n, p) in enumerate(items)]}
    return f'<nav class="crumbs" aria-label="Breadcrumb">{vis}</nav>', ld

def datebox(e):
    s, en = D(e["start_date"]), D(e["end_date"] or e["start_date"])
    sub = (f"to {en.day}" if en.month == s.month else f"to {en.strftime('%-d %b')}") if en != s else s.strftime("%a")
    return f'<div class="datebox" aria-hidden="true"><small>{s.strftime("%b")}</small><b>{s.day}</b><span>{sub}</span></div>'

def drange(e):
    """Big/small date parts for poster-style cards: ('12–17', 'Apr 2027')."""
    s, en = D(e["start_date"]), D(e["end_date"] or e["start_date"])
    if en == s: return f"{s.day}", s.strftime("%b %Y")
    if en.month == s.month: return f"{s.day}–{en.day}", s.strftime("%b %Y")
    return f"{s.day}–{en.day}", f"{s.strftime('%b')}–{en.strftime('%b %Y')}"

def until(e):
    n = (D(e["start_date"]) - D(BUILD_DATE)).days
    return "happening now" if n <= 0 else "tomorrow" if n == 1 else f"in {n} days"

ICON_PIN = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'
ICON_CAL = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

def row(S, path, e):
    return f"""<li class="erow t-{e['category_slug']}" data-id="{E(e['event_id'])}" data-start="{e['start_date']}" data-end="{e['end_date'] or e['start_date']}" data-month="{D(e['start_date']).month}" data-region="{E(e['region'])}" data-country="{E(e['country'])}" data-category="{E(e['category'])}" data-q="{E((e['event_name']+' '+e['where']+' '+e['category']+' '+(e['audience_focus'] or '')).lower())}">
  {datebox(e)}
  <div class="emain"><h3><a href="{S.href(path, e['path'])}">{E(e['event_name'])} {YEAR}</a>{status_pill(e)}<span class="pill past-pill" hidden>Past</span></h3>
    <p class="where"><span>{ICON_CAL}{E(e['date_display'])}</span><span>{ICON_PIN}{E(e['where'])}</span></p></div>
  <span class="ecat">{E(e['category'])}</span>
  <span class="arrow" aria-hidden="true">{ARROW}</span>
</li>"""

def card(S, path, e):
    big, small = drange(e)
    return f"""<a class="ecard t-{e['category_slug']}" href="{S.href(path, e['path'])}" data-end="{e['end_date'] or e['start_date']}">
 <div class="poster"><span class="pcat">{E(e['category'])}</span><div class="pdate"><b>{big}</b><small>{small}</small></div><span class="pcity">{ICON_PIN}{E(e['where'])}</span></div>
 <div class="cbody"><h3>{E(e['event_name'])} {YEAR}</h3><p>{E(e['audience_focus'])}</p></div>
</a>"""

def featured(S, path, pub):
    """Next four upcoming events as equal cards; the next one is highlighted in brand blue."""
    up = ([e for e in pub if D(e["end_date"] or e["start_date"]) >= D(BUILD_DATE)] or pub)[:4]
    cards = "".join(f"""<a class="ucard2{' next' if i == 0 else ''}" href="{S.href(path, e['path'])}" data-start="{e['start_date']}" data-end="{e['end_date'] or e['start_date']}">
   <div class="uc-top"><span class="uc-when">{'Next up' if i == 0 else E(e['category'])}</span><span class="cd" data-start="{e['start_date']}" data-end="{e['end_date'] or e['start_date']}">{until(e)}</span></div>
   <div class="uc-date"><b>{drange(e)[0]}</b><small>{drange(e)[1]}</small></div>
   <h3>{E(e['event_name'])} {YEAR}</h3>
   <p>{ICON_PIN}{E(e['where'])}</p>
  </a>""" for i, e in enumerate(up))
    return f"""<section class="featured" aria-labelledby="feat-h">
 <div class="shead"><h2 id="feat-h">Coming up next</h2></div>
 <div class="ugrid4">{cards}</div>
</section>"""

def monthstrip(pub):
    c = Counter(D(e["start_date"]).month for e in pub)
    cells = "".join(f'<button type="button" class="mcell" data-m="{m}" {"disabled" if not c[m] else ""} aria-label="{MONTHS[m-1]} {YEAR}"><span>{MONTHS[m-1][:3]}</span><i>{"".join("<em></em>" for _ in range(min(c[m], 5)))}</i></button>' for m in range(1, 13))
    return f'<nav class="mstrip" aria-label="Jump to month">{cells}</nav>'

def group_list(S, path, evs):
    by = defaultdict(list)
    for e in evs: by[(D(e["start_date"]).year, D(e["start_date"]).month)].append(e)
    out = []
    for (y, m), items in sorted(by.items()):
        out.append(f'<section class="mgroup" data-m="{m}"><h2 class="month">{MONTHS[m-1]} {y} <small>{len(items)} event{"s" if len(items)!=1 else ""}</small></h2><ul class="elist">{"".join(row(S, path, e) for e in items)}</ul></section>')
    return "".join(out)

def nl_block(S, path, src, text=None):
    return f"""<section class="nlstrip" aria-labelledby="nl-{src}"><div><h3 id="nl-{src}">Never miss a creator economy event.</h3><p>{E(text or "Subscribe to " + NEWSLETTER + " for upcoming events plus the week's creator launches, investments and acquisitions in one five-minute read. Free, every Monday.")}</p></div>
<form class="nlf" data-src="{src}"><label class="sr" for="nle-{src}">Email</label><input id="nle-{src}" type="email" required placeholder="you@example.com"><button class="btn btn-white">Subscribe free</button></form><p class="ok" role="status" hidden></p></section>"""

def gcal(e):
    s = D(e["start_date"]); en = D(e["end_date"] or e["start_date"]) + datetime.timedelta(days=1)
    from urllib.parse import quote
    loc = ", ".join(x for x in [e["venue_show"], e["where"]] if x)
    return ("https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + quote(f"{e['event_name']} {YEAR}") +
            f"&dates={s:%Y%m%d}/{en:%Y%m%d}&details=" + quote(f"Official website: {e['official_url']}\nListing: {SITE}/{e['path']}") + "&location=" + quote(loc))

def ics(e):
    s = D(e["start_date"]); en = D(e["end_date"] or e["start_date"]) + datetime.timedelta(days=1)
    esc = lambda t: t.replace("\\", "\\\\").replace(",", "\\,").replace(";", "\\;").replace("\n", "\\n")
    loc = ", ".join(x for x in [e["venue_show"], e["where"]] if x)
    return "\r\n".join(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Famevest//Events//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
        f"UID:{e['event_id'].lower()}-{YEAR}@famevest.com", f"DTSTAMP:{e['verification']['checked_on'].replace('-','')}T000000Z",
        f"DTSTART;VALUE=DATE:{s:%Y%m%d}", f"DTEND;VALUE=DATE:{en:%Y%m%d}", f"SUMMARY:{esc(e['event_name'] + ' ' + str(YEAR))}",
        f"LOCATION:{esc(loc)}", f"DESCRIPTION:{esc('Official website: ' + e['official_url'])}", f"URL:{SITE}/{e['path']}",
        "END:VEVENT", "END:VCALENDAR", ""])

STATUS_LD = {"Scheduled": "EventScheduled", "Postponed": "EventPostponed", "Cancelled": "EventCancelled", "Rescheduled": "EventRescheduled"}
def ev_status(e):
    """Editor-set status (verification log: event_status) or Completed once the end date has passed."""
    st = (e.get("verification") or {}).get("event_status") or "Scheduled"
    if st == "Scheduled" and D(e["end_date"] or e["start_date"]) < D(BUILD_DATE): return "Completed"
    return st
def status_pill(e):
    st = ev_status(e)
    return "" if st == "Scheduled" else f'<span class="pill {"st-x" if st == "Cancelled" else "st-w" if st in ("Postponed", "Rescheduled") else "st-done"}">{st}</span>'
def extra_facts(e):
    v = e.get("verification") or {}
    out = []
    if v.get("ticket_price"): out.append(("Tickets", E(v["ticket_price"])))
    if v.get("access"): out.append(("Access", E(v["access"])))
    if v.get("speakers"): out.append(("Confirmed speakers", ", ".join((f'<a href="{E(x["profile"])}">{E(x["name"])}</a>' if x.get("profile") else E(x["name"])) for x in v["speakers"])))
    return "".join(f"<div><dt>{k}</dt><dd>{h}</dd></div>" for k, h in out)

def event_jsonld(e):
    a = e["addr"]
    ev = {"@context": "https://schema.org", "@type": "Event", "name": f"{e['event_name']} {YEAR}", "startDate": e["start_date"],
          "endDate": e["end_date"] or e["start_date"], "eventStatus": "https://schema.org/" + STATUS_LD.get((e.get("verification") or {}).get("event_status") or "Scheduled", "EventScheduled"),
          "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
          "location": {"@type": "Place", "name": e["venue_show"], "address": {"@type": "PostalAddress", "streetAddress": a["street"],
              "addressLocality": a["locality"], **({"addressRegion": a["region"]} if a.get("region") else {}), "postalCode": a["postal"], "addressCountry": a["country"]}},
          "description": e["meta_description"], "url": e["official_url"]}
    return ev

def host(u): return re.sub(r"^www\.", "", re.sub(r"^https?://([^/]+).*$", r"\1", u or ""))

# ---------------------------------------------------------------- pages
def page_event(S, e, pub, landing_idx):
    path = e["path"]; v = e["verification"]
    reg_path = f"events/{YEAR}/{e['region_slug']}"
    items = [("Home", ""), ("Events", "events")] + ([(e["region"], reg_path)] if reg_path in landing_idx else []) + [(f"{e['event_name']} {YEAR}", path)]
    cr, crld = crumbs(S, path, items)
    lds = [crld] + ([event_jsonld(e)] if e["jsonld"] else [])
    rel = [x for x in pub if x is not e and (x["category"] == e["category"] or x["region"] == e["region"])]
    rel.sort(key=lambda x: (x["category"] != e["category"], abs((D(x["start_date"]) - D(e["start_date"])).days)))
    rel = rel[:4] or [x for x in pub if x is not e][:4]
    faqs = [(e["faq_question_1"], e["faq_answer_1"]), (e["faq_question_2"], e["faq_answer_2"]),
            (f"Where can I get tickets for {e['event_name']}?", f"Tickets and registration are handled by the organizer on the official website ({host(e['official_url'])}). Famevest does not sell tickets.")]
    cat_path = f"events/{YEAR}/category/{e['category_slug']}"
    cat_html = f'<a href="{S.href(path, cat_path)}">{E(e["category"])}</a>' if cat_path in landing_idx else E(e["category"])
    s_end = D(e["end_date"] or e["start_date"])
    when_long = fmt(e["start_date"], True) + (f" to {fmt(s_end, True)}" if e["end_date"] and e["end_date"] != e["start_date"] else "")
    sources = [("Official website", e["official_url"])]
    if v["source_url"] not in (e["official_url"],): sources.append(("Date verification source", v["source_url"]))
    if e["evidence_url"] and e["evidence_url"] not in [s[1] for s in sources]: sources.append(("Additional evidence", e["evidence_url"]))
    big, small = drange(e)
    ics_href = S.href(path, path + '/event.ics').replace('/index.html','') if S.preview else '/' + path + '/event.ics'
    venue = E(e['venue_show']) if e['venue_show'] else "Venue to be announced by the organizer"
    body = f"""<div class="ehero t-{e['category_slug']}"><div class="wrap">{cr}
<div class="ehgrid">
 <header class="ehead">
  <div class="pills"><a class="pill tint" href="{S.href(path, cat_path) if cat_path in landing_idx else S.href(path,'events')}">{E(e['category'])}</a>{status_pill(e)}<span class="pill past-pill" data-end="{e['end_date'] or e['start_date']}" hidden>Past event</span></div>
  <h1>{E(e['event_name'])} {YEAR}</h1>
  <p class="answer">{E(e['aeo_answer'])}</p>
 </header>
 <div class="ticket">
  <div class="tdate"><b>{big}</b><small>{small}</small></div>
  <ul class="tinfo"><li>{ICON_CAL}<span>{E(when_long)}</span></li><li>{ICON_PIN}<span>{E(e['where'])}<br><span class="muted">{venue}</span></span></li></ul>
  <a class="btn btn-dark full" href="{E((e.get('verification') or {}).get('registration_url') or e['official_url'])}" rel="noopener" target="_blank">Register on the official site ↗</a>
  <div class="tacts"><a class="btn btn-line" href="{E(gcal(e))}" rel="noopener nofollow" target="_blank">Google Calendar</a><a class="btn btn-line" href="{ics_href}" download="{E(e['slug'])}.ics">.ics file</a></div>
  <button class="tcopy" data-copy="{S.canon(path)}">Copy link</button>
 </div>
</div></div></div>
<div class="wrap">
<article class="event">
 <div class="egrid">
  <div>
   <section class="sec"><h2>What is {E(e['event_name'])}?</h2><p>{E(v.get('context') or '')}</p><p>The {YEAR} edition focuses on {E((e['audience_focus'] or '').lower())}.</p></section>
   <section class="sec"><h2>Who should attend?</h2><p>{E(e['faq_answer_2'])}</p></section>
   <section class="sec faq"><h2>Frequently asked questions</h2>{''.join(f'<details {"open" if i==0 else ""}><summary>{E(q)}</summary><p>{E(a)}</p></details>' for i,(q,a) in enumerate(faqs))}</section>
   <section class="sec"><h2>Sources</h2><ul class="sources">{''.join(f'<li><span>{E(n)}</span><a href="{E(u)}" rel="noopener" target="_blank">{E(host(u))} ↗</a></li>' for n,u in sources)}</ul>
    <p class="muted small">Last checked against the official source on {fmt(v['checked_on'])}. Famevest lists events independently; we are not the organizer. Spotted an error? <a href="{S.href(path,'events/submit')}?correction={E(e['event_id'])}">Send a correction</a>.</p></section>
  </div>
  <aside class="side">
   <dl class="facts">
    <div><dt>When</dt><dd>{E(e['date_display'])}</dd></div>
    <div><dt>Where</dt><dd>{E(e['where'])}</dd></div>
    <div><dt>Focus</dt><dd>{E(e['audience_focus'])}</dd></div>
    <div><dt>Category</dt><dd>{cat_html}</dd></div>
    {extra_facts(e)}
   </dl>
   <div class="box"><h3>Organizing an event?</h3><p class="muted">Get your creator economy event listed or corrected.</p><a class="btn btn-line full" href="{S.href(path,'events/submit')}">Submit an event</a></div>
  </aside>
 </div>
</article>
<section class="related"><div class="shead"><h2>Related events</h2><a class="textlink" href="{S.href(path,'events')}">All {YEAR} events →</a></div><div class="cgrid">{''.join(card(S, path, x) for x in rel)}</div></section>
{nl_block(S, path, 'event', f"Subscribe to get dates like {e['event_name']}'s, plus the week's creator launches and investments, in one five-minute read every Monday.")}
</div>"""
    title = f"{e['seo_title']} | {BRAND}"
    kw = "; ".join(x for x in [e["primary_keyword"], e["secondary_keywords"]] if x)
    S.write(path, head(S, path, title, e["meta_description"], jsonld=lds, keywords=kw) + body + foot(S, path))
    S.write(path + "/event.ics", ics(e))

def page_hub(S, pub, landing, data):
    path = "events"
    cr, crld = crumbs(S, path, [("Home", ""), ("Events", "events")])
    itemlist = {"@context": "https://schema.org", "@type": "ItemList", "name": f"Creator economy events {YEAR}",
                "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": S.canon(e["path"]), "name": f"{e['event_name']} {YEAR}"} for i, e in enumerate(pub)]}
    countries = sorted({e["country"] for e in pub}); regions = sorted({e["region"] for e in pub}); cats = sorted({e["category"] for e in pub})
    statuses = sorted({e["date_status"] for e in pub}); months = sorted({D(e["start_date"]).month for e in pub})
    last = max(e["verification"]["checked_on"] for e in pub)
    opt = lambda vals, lab=lambda x: x: "".join(f'<option value="{E(x)}">{E(lab(x))}</option>' for x in vals)
    browse = lambda kind: "".join(f'<a class="chip" href="{S.href(path, p)}">{E(n)} <span>{c}</span></a>' for p, (k, n, c, idx) in landing.items() if k == kind)
    cal_data = [{"id": e["event_id"], "n": e["event_name"], "s": e["start_date"], "e": e["end_date"] or e["start_date"], "u": S.href(path, e["path"])} for e in pub]
    body = f"""<div class="wrap">{cr}
<section class="hubhero big evhero">
 <div><span class="kicker">Famevest Events · {YEAR}</span><h1>Creator economy events {YEAR}</h1>
  <p class="lead">Creator conferences, influencer marketing summits and industry meetups worldwide, with official links.</p></div>
</section>
{featured(S, path, pub)}
<div class="shead" id="calendar"><h2>The {YEAR} calendar</h2><p class="muted">Pick a month, filter by place or category, or switch to the calendar view.</p></div>
<form class="toolbar" id="filters" role="search" aria-label="Filter events" onsubmit="return false">
 <label class="field"><span class="sr">Search events</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" name="q" placeholder="Search events, cities…"></label>
 <label class="sr" for="f-month">Month</label><select class="sel" id="f-month" name="month"><option value="">All months</option>{opt(months, lambda m: MONTHS[m-1] + " " + str(YEAR))}</select>
 <button type="button" class="morefilt" onclick="this.closest('form').classList.toggle('mopen');this.setAttribute('aria-expanded',this.closest('form').classList.contains('mopen'))" aria-expanded="false">More filters</button>
 <label class="sr" for="f-region">Region</label><select class="sel" id="f-region" name="region"><option value="">All regions</option>{opt(regions)}</select>
 <label class="sr" for="f-country">Country</label><select class="sel" id="f-country" name="country"><option value="">All countries</option>{opt(countries)}</select>
 <label class="sr" for="f-category">Category</label><select class="sel" id="f-category" name="category"><option value="">All categories</option>{opt(cats)}</select>
 <div class="seg" role="group" aria-label="Time"><button type="button" data-when="upcoming" class="on">Upcoming</button><button type="button" data-when="past">Past</button><button type="button" data-when="all">All</button></div>
 <div class="seg" role="group" aria-label="View"><button type="button" data-view="list" class="on">List</button><button type="button" data-view="cal">Calendar</button></div>
</form>
<p class="resultbar" id="resultbar" aria-live="polite"></p>
<div id="listview">{group_list(S, path, pub)}<div class="morewrap"><button type="button" class="btn btn-line" id="showmore" hidden>Show more events</button></div><div class="empty" id="empty" hidden><h3>No events match these filters</h3><p>Try another month or region, or <a href="{S.href(path,'events/submit')}">submit an event</a>.</p></div></div>
<div id="calview" hidden></div>
<section class="cta2 evsubmit"><div><h2>Hosting a creator economy event?</h2><p>Organizers can submit events for review. We check every date against the official website.</p></div><a class="btn btn-dark" href="{S.href(path,'events/submit')}">Submit an event</a></section>
{nl_block(S, path, 'hub')}
</div>"""
    cal_json = json.dumps(cal_data, ensure_ascii=False).replace("</", "<\\/")
    data_tag = f'<script id="evdata" type="application/json">{cal_json}</script>'
    S.write(path, head(S, path, f"Creator Economy Events {YEAR} | Global Calendar | {BRAND}",
        f"Creator economy events {YEAR}: verified dates for creator conferences, influencer marketing summits and industry meetups worldwide, with official links.",
        jsonld=[crld, itemlist], keywords=f"creator economy events {YEAR}; creator conferences {YEAR}; influencer marketing conferences {YEAR}") + body + foot(S, path, data_tag))

def page_landing(S, path, kind, name, evs, spec, indexable, pub):
    cr, crld = crumbs(S, path, [("Home", ""), ("Events", "events"), (name, path)])
    cities = sorted({e["city"] for e in evs if e["city"]})
    months = sorted({D(e["start_date"]).month for e in evs})
    span = MONTHS[months[0]-1] + (f" to {MONTHS[months[-1]-1]}" if len(months) > 1 else "")
    noun = "event" if len(evs) == 1 else "events"
    if kind == "region": h1 = f"Creator events in {name} {YEAR}"; lead = f"{len(evs)} creator economy {noun} in {name} in {YEAR}, running {span}" + (f" across {', '.join(cities[:-1])} and {cities[-1]}." if len(cities) > 1 else f" in {cities[0]}.")
    elif kind == "country": h1 = f"Creator events in {name} {YEAR}"; lead = f"{len(evs)} creator economy {noun} in {name} in {YEAR}, from {span}" + (f", in {', '.join(cities[:-1])} and {cities[-1]}." if len(cities) > 1 else f", in {cities[0]}.")
    else: h1 = f"{name} events {YEAR}"; lead = f"{len(evs)} {name.lower()} {noun} worldwide in {YEAR}, from {span}, in " + ", ".join(sorted({e['country'] for e in evs})) + "."
    lead += " Dates are checked against each organizer's official website."
    title = (spec["seo_title"] if spec else h1) + f" | {BRAND}"
    desc = f"{h1}: verified dates, locations and official links for {len(evs)} {noun}" + (f" in {', '.join(cities[:3])}" if cities else "") + "."
    itemlist = {"@context": "https://schema.org", "@type": "ItemList", "name": h1, "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "url": S.canon(e["path"]), "name": f"{e['event_name']} {YEAR}"} for i, e in enumerate(evs)]}
    body = f"""<div class="wrap">{cr}
<section class="hubhero"><div><span class="kicker">{"Category" if kind=="category" else "Region" if kind=="region" else "Country"} · {YEAR}</span><h1>{E(h1)}</h1><p class="lead">{E(lead)}</p></div></section>
{group_list(S, path, evs)}
<p class="back"><a class="textlink" href="{S.href(path,'events')}">← All {YEAR} creator events</a></p>
<section class="cta2"><div><h2>Know an event we're missing{(' in ' + E(name)) if kind != 'category' else ''}?</h2><p>Organizers can submit events for review.</p></div><a class="btn btn-dark" href="{S.href(path,'events/submit')}">Submit an event</a></section>
{nl_block(S, path, kind)}
</div>"""
    S.write(path, head(S, path, title, desc, robots="index,follow" if indexable else "noindex,follow", jsonld=[crld, itemlist]) + body + foot(S, path))

def page_submit(S, pub):
    path = "events/submit"
    cr, crld = crumbs(S, path, [("Home", ""), ("Events", "events"), ("Submit an event", path)])
    cats = sorted({e["category"] for e in pub} | {"Creator commerce", "Content marketing", "Food creators", "Adjacent technology"})
    body = f"""<div class="wrap narrow">{cr}
<section class="hubhero"><div><h1>Submit an event</h1><p class="lead">Organizers can submit creator economy events, corrections to existing listings or media partnership inquiries. We publish an event only after its dates are confirmed on an official source. Submitting does not guarantee a listing, and listings are never sold.</p></div></section>
<form class="submit" id="submitForm" data-endpoint="{E(FORM_ENDPOINT)}">
 <fieldset><legend>What would you like to do?</legend>
  <div class="fopt" role="radiogroup"><label><input type="radio" name="inquiry" value="listing" checked><span>List an event</span></label><label><input type="radio" name="inquiry" value="correction"><span>Correct a listing</span></label><label><input type="radio" name="inquiry" value="media_partnership"><span>Media partnership</span></label></div>
  <p class="muted small" style="margin:6px 0 0">Media partnerships are handled separately from editorial listings and never affect whether an event is listed.</p>
 </fieldset>
 <fieldset><legend>Event</legend>
  <label>Event name<input name="event_name" required></label>
  <div class="two"><label>Start date<input type="date" name="start_date" required></label><label>End date<input type="date" name="end_date"></label></div>
  <div class="two"><label>City<input name="city" required></label><label>Country<input name="country" required></label></div>
  <label>Venue <span class="muted">(if announced)</span><input name="venue"></label>
  <label>Category<select name="category" class="sel">{''.join(f'<option>{E(c)}</option>' for c in cats)}<option>Other</option></select></label>
  <label>Official event website<input type="url" name="official_url" required placeholder="https://"></label>
  <label>Page confirming the dates <span class="muted">(if different)</span><input type="url" name="evidence_url" placeholder="https://"></label>
  <label>Short description<textarea name="description" rows="3" maxlength="400"></textarea></label>
  <label>Correction to an existing listing? <span class="muted">(event name or ID)</span><input name="correction" id="correction"></label>
 </fieldset>
 <fieldset><legend>Contact</legend>
  <div class="two"><label>Your name<input name="name" required></label><label>Work email<input type="email" name="email" required></label></div>
  <label>Your role<select name="role" class="sel"><option>Organizer</option><option>Agency / PR for the organizer</option><option>Attendee or reader</option></select></label>
  <label class="check"><input type="checkbox" name="consent" required> I confirm the details are accurate and agree that Famevest may contact me about this submission.</label>
  <label class="check"><input type="checkbox" name="newsletter"> Also send me {NEWSLETTER} (optional).</label>
 </fieldset>
 <button class="btn btn-dark">Submit for review</button>
 <p class="ok" role="status" hidden></p>
</form>
</div>"""
    S.write(path, head(S, path, f"Submit a Creator Economy Event | {BRAND} Events",
        "Organizers can submit creator economy events and corrections to the Famevest events directory. Listings are published after dates are confirmed on an official source.",
        jsonld=[crld]) + body + foot(S, path))

# ---------------------------------------------------------------- build
def build(preview=None):
    S = Site(preview)
    data, pub, review, internal = load()
    specs = {re.sub(r"/+$", "", s["path"].strip()).strip("/"): s for s in json.loads((ROOT / "data/landing-pages.json").read_text())}
    landing = {}  # path -> (kind, name, count, indexable)
    groups = [("region", "region", "region_slug", lambda s: f"events/{YEAR}/{s}"),
              ("country", "country", "country_slug", lambda s: f"events/{YEAR}/country/{s}"),
              ("category", "category", "category_slug", lambda s: f"events/{YEAR}/category/{s}")]
    for kind, key, skey, mk in groups:
        by = defaultdict(list)
        for e in pub: by[(e[key], e[skey])].append(e)
        for (name, slug), evs in sorted(by.items(), key=lambda x: (-len(x[1]), x[0][0])):
            landing[mk(slug)] = (kind, name, len(evs), len(evs) >= MIN_INDEX)
    if S.out.exists() and preview: shutil.rmtree(S.out / "events", ignore_errors=True)
    # assets
    for f in ("events.css", "events.js", "fonts/Urbanist.woff2", "fonts/OFL.txt"):
        (S.out / "assets" / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(ROOT / "tools/assets" / f, S.out / "assets" / f)
    page_hub(S, pub, landing, data)
    for e in pub: page_event(S, e, pub, landing)
    for kind, key, skey, mk in groups:
        by = defaultdict(list)
        for e in pub: by[(e[key], e[skey])].append(e)
        for (name, slug), evs in by.items():
            p = mk(slug); page_landing(S, p, kind, name, evs, specs.get(p), landing[p][3], pub)
    page_submit(S, pub)
    # sitemap (indexable pages only) + robots
    last = max(e["verification"]["checked_on"] for e in pub)
    urls = [("", BUILD_DATE), ("events", last)] + [(e["path"], e["verification"]["checked_on"]) for e in pub] + \
           [(p, last) for p, v in landing.items() if v[3]] + [("events/submit", last)]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + \
         "".join(f"  <url><loc>{S.canon(p)}</loc><lastmod>{d}</lastmod></url>\n" for p, d in urls) + "</urlset>\n"
    S.write("sitemap.xml", sm)
    S.write("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
    # upcoming events for the app (newsletter issue preview)
    up = sorted([e for e in pub if ev_status(e) == "Scheduled"], key=lambda e: e["start_date"])[:6]
    (ROOT / "data/.app-events.json").write_text(json.dumps([{"name": f"{e['event_name']} {YEAR}", "when": e["date_display"], "where": e["where"], "url": S.href("", e["path"])} for e in up], ensure_ascii=False))
    # review queue (internal; never deployed)
    rq = [{k: e.get(k) for k in ("event_id", "event_name", "start_date", "end_date", "city", "country", "date_status", "publish_action", "official_url", "evidence_url", "editorial_notes")}
          | {"review_reason": (e.get("verification") or {}).get("reason") or ("Marked 'Review before publishing' in the database" if e["publish_action"] != "Publish" else "")} for e in review]
    (ROOT / "data/review-queue.json").write_text(json.dumps(rq, ensure_ascii=False, indent=1))
    print(f"published {len(pub)} | review queue {len(review)} | internal {len(internal)} | landing pages {len(landing)} "
          f"(indexed {sum(v[3] for v in landing.values())}) | Event JSON-LD {sum(e['jsonld'] for e in pub)} | sitemap urls {len(urls)} -> {S.out}")

if __name__ == "__main__":
    a = sys.argv[1:]
    build(a[a.index("--preview") + 1] if "--preview" in a else None)
