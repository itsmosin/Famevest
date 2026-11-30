"""Original Famevest editorial graphics for Stories (inline SVG, 1200x630).

Charts use only figures stated in the article they illustrate; captions say whether
the figures are announced, reported or hypothetical. No photography is scraped.
Fine print sits in <g class="fine"> and is dropped in compact (card) mode.
"""
import re, html, math

WM_W, WM_H = 1767, 326
WM_PATH = 'M1713 234 L1698 240 L1694 243 L1685 253 L1681 261 L1680 267 L1679 268 L1679 286 L1685 300 L1691 308 L1697 313 L1704 317 L1706 317 L1709 319 L1712 319 L1713 320 L1729 320 L1730 319 L1733 319 L1743 315 L1753 308 L1753 307 L1758 302 L1764 290 L1765 281 L1766 280 L1766 271 L1765 270 L1765 266 L1761 256 L1757 250 L1749 242 L1738 236 L1732 235 L1731 234ZM946 110 L947 115 L952 124 L952 126 L957 136 L959 143 L964 152 L965 157 L967 160 L969 167 L972 172 L974 179 L980 191 L980 193 L986 206 L987 211 L991 218 L991 220 L997 232 L997 234 L999 237 L999 239 L1001 242 L1001 244 L1003 247 L1005 254 L1012 268 L1015 278 L1020 288 L1022 295 L1025 300 L1025 302 L1027 305 L1027 307 L1029 310 L1031 317 L1080 317 L1081 313 L1083 310 L1083 308 L1086 303 L1088 296 L1091 291 L1091 289 L1095 281 L1095 279 L1104 260 L1106 253 L1112 241 L1114 234 L1118 227 L1118 225 L1120 222 L1122 215 L1125 210 L1127 203 L1132 194 L1135 184 L1139 177 L1140 172 L1145 163 L1147 156 L1151 149 L1153 142 L1160 128 L1160 126 L1163 121 L1163 119 L1166 114 L1167 110 L1112 110 L1111 111 L1058 241 L1057 241 L1055 238 L1055 236 L1051 228 L1050 223 L1048 220 L1047 215 L1045 212 L1045 210 L1043 207 L1043 205 L1037 192 L1036 187 L1034 184 L1033 179 L1030 174 L1029 169 L1026 164 L1026 162 L1022 154 L1022 152 L1017 141 L1016 136 L1014 133 L1014 131 L1012 128 L1010 121 L1007 116 L1006 111 L1005 110ZM1435 105 L1434 106 L1422 107 L1421 108 L1418 108 L1417 109 L1406 112 L1390 121 L1378 133 L1371 145 L1371 147 L1368 154 L1367 166 L1366 167 L1367 182 L1368 183 L1368 186 L1369 187 L1370 192 L1372 195 L1372 197 L1379 207 L1385 213 L1394 219 L1409 226 L1411 226 L1418 229 L1425 230 L1429 232 L1432 232 L1433 233 L1448 236 L1452 238 L1455 238 L1466 243 L1470 246 L1474 251 L1474 253 L1475 254 L1475 263 L1474 264 L1474 266 L1466 275 L1460 278 L1453 279 L1452 280 L1437 280 L1436 279 L1432 279 L1431 278 L1426 277 L1419 273 L1410 264 L1406 258 L1404 253 L1402 253 L1394 257 L1392 259 L1379 265 L1377 267 L1366 272 L1364 274 L1361 275 L1361 277 L1370 293 L1382 305 L1390 311 L1402 317 L1404 317 L1411 320 L1418 321 L1419 322 L1434 323 L1435 324 L1453 324 L1454 323 L1461 323 L1462 322 L1471 321 L1472 320 L1475 320 L1476 319 L1484 317 L1498 310 L1504 306 L1514 296 L1522 284 L1522 282 L1525 276 L1526 269 L1527 268 L1528 249 L1527 248 L1526 239 L1520 225 L1515 218 L1507 210 L1501 206 L1484 198 L1482 198 L1478 196 L1475 196 L1471 194 L1468 194 L1467 193 L1464 193 L1463 192 L1460 192 L1459 191 L1456 191 L1455 190 L1440 187 L1434 184 L1432 184 L1426 181 L1419 173 L1419 171 L1418 170 L1418 164 L1419 163 L1420 158 L1427 151 L1435 148 L1452 148 L1462 152 L1469 158 L1475 169 L1477 169 L1492 161 L1494 161 L1500 158 L1502 156 L1517 149 L1517 147 L1514 142 L1513 138 L1507 130 L1496 120 L1490 117 L1488 115 L1484 113 L1482 113 L1479 111 L1477 111 L1473 109 L1470 109 L1466 107 L1462 107 L1461 106 L1453 106 L1452 105ZM1246 105 L1245 106 L1237 106 L1236 107 L1232 107 L1231 108 L1224 109 L1223 110 L1212 113 L1196 121 L1184 130 L1171 143 L1163 154 L1159 163 L1157 165 L1154 171 L1154 173 L1149 186 L1148 193 L1147 194 L1145 220 L1146 221 L1146 235 L1147 236 L1147 241 L1148 242 L1149 249 L1150 250 L1152 258 L1154 261 L1154 263 L1156 265 L1156 267 L1160 273 L1162 278 L1177 296 L1178 296 L1184 302 L1195 310 L1214 319 L1224 321 L1225 322 L1228 322 L1229 323 L1234 323 L1235 324 L1259 325 L1260 324 L1275 323 L1276 322 L1279 322 L1280 321 L1283 321 L1284 320 L1289 319 L1292 317 L1297 316 L1317 305 L1328 295 L1329 295 L1329 294 L1332 292 L1332 291 L1338 285 L1340 281 L1347 272 L1353 260 L1353 258 L1352 257 L1337 254 L1333 252 L1330 252 L1323 249 L1320 249 L1319 248 L1316 248 L1311 246 L1306 246 L1301 255 L1287 268 L1271 275 L1261 276 L1260 277 L1246 277 L1245 276 L1241 276 L1240 275 L1232 273 L1224 269 L1217 264 L1212 259 L1207 252 L1205 248 L1205 245 L1209 243 L1224 240 L1228 238 L1231 238 L1232 237 L1239 236 L1243 234 L1258 231 L1262 229 L1266 229 L1270 227 L1273 227 L1274 226 L1281 225 L1285 223 L1296 221 L1297 220 L1307 218 L1311 216 L1314 216 L1315 215 L1318 215 L1319 214 L1334 211 L1341 208 L1356 205 L1357 203 L1356 202 L1356 195 L1355 194 L1355 190 L1354 189 L1353 181 L1352 180 L1349 169 L1342 155 L1340 153 L1335 144 L1328 137 L1328 136 L1327 136 L1319 128 L1306 119 L1298 115 L1296 115 L1291 112 L1289 112 L1282 109 L1279 109 L1274 107 L1270 107 L1269 106 L1261 106 L1260 105ZM1295 177 L1295 180 L1289 183 L1274 186 L1270 188 L1267 188 L1266 189 L1263 189 L1262 190 L1259 190 L1258 191 L1255 191 L1254 192 L1243 194 L1239 196 L1236 196 L1235 197 L1232 197 L1227 199 L1223 199 L1222 200 L1219 200 L1218 201 L1215 201 L1214 202 L1211 202 L1210 203 L1207 203 L1202 205 L1199 205 L1198 204 L1198 202 L1199 201 L1199 196 L1200 195 L1200 192 L1201 191 L1202 186 L1210 173 L1217 166 L1226 160 L1239 155 L1243 155 L1244 154 L1262 154 L1263 155 L1267 155 L1268 156 L1273 157 L1283 163 L1292 172ZM854 105 L853 106 L843 106 L842 107 L838 107 L837 108 L826 110 L820 113 L818 113 L813 116 L811 116 L796 125 L779 140 L779 141 L769 153 L767 158 L765 160 L760 170 L760 172 L756 182 L756 185 L754 190 L754 194 L753 195 L753 201 L752 202 L752 231 L753 232 L753 238 L754 239 L754 243 L755 244 L756 251 L757 252 L758 257 L760 260 L760 262 L766 274 L779 292 L780 292 L790 302 L803 311 L813 316 L815 316 L818 318 L820 318 L830 322 L840 323 L841 324 L848 324 L849 325 L864 325 L865 324 L875 324 L876 323 L881 323 L882 322 L889 321 L890 320 L901 317 L917 309 L923 305 L932 297 L933 297 L947 282 L955 270 L959 262 L960 258 L958 258 L951 255 L940 253 L933 250 L930 250 L929 249 L926 249 L925 248 L922 248 L917 246 L913 246 L905 258 L900 263 L890 270 L886 272 L884 272 L877 275 L870 276 L869 277 L853 277 L852 276 L848 276 L847 275 L844 275 L843 274 L838 273 L827 267 L813 252 L811 248 L811 245 L812 244 L822 242 L826 240 L837 238 L838 237 L848 235 L849 234 L853 234 L854 233 L864 231 L868 229 L876 228 L880 226 L887 225 L891 223 L894 223 L898 221 L905 220 L909 218 L912 218 L913 217 L920 216 L924 214 L927 214 L928 213 L943 210 L950 207 L957 206 L962 204 L962 197 L961 196 L961 191 L960 190 L958 179 L957 178 L956 173 L954 170 L954 168 L952 165 L952 163 L948 155 L937 140 L928 131 L927 131 L915 121 L910 119 L908 117 L906 117 L894 111 L884 109 L883 108 L880 108 L879 107 L874 107 L873 106ZM901 178 L901 180 L898 182 L890 183 L886 185 L883 185 L878 187 L874 187 L873 188 L863 190 L862 191 L858 191 L854 193 L843 195 L836 198 L828 199 L824 201 L821 201 L820 202 L817 202 L816 203 L813 203 L808 205 L805 205 L804 204 L805 195 L806 194 L807 188 L814 175 L824 165 L833 159 L843 155 L847 155 L848 154 L868 154 L869 155 L876 156 L886 161 L890 165 L891 165 L897 171ZM447 111 L447 114 L446 115 L446 214 L447 215 L447 227 L446 228 L446 317 L500 317 L500 186 L506 172 L514 164 L520 160 L522 160 L526 158 L532 158 L533 157 L543 158 L550 161 L554 164 L560 171 L564 181 L564 185 L565 186 L565 317 L619 317 L619 190 L620 189 L620 184 L621 183 L621 180 L625 172 L634 163 L642 159 L645 159 L646 158 L662 158 L671 162 L675 165 L680 171 L684 180 L684 184 L685 185 L685 317 L728 317 L729 318 L739 317 L739 168 L738 167 L738 162 L737 161 L736 154 L730 139 L724 130 L711 118 L696 110 L694 110 L687 107 L676 106 L675 105 L660 105 L659 106 L654 106 L653 107 L649 107 L648 108 L642 109 L626 117 L620 121 L611 130 L611 131 L606 136 L605 136 L599 127 L591 119 L582 114 L580 112 L578 112 L573 109 L567 108 L563 106 L557 106 L556 105 L544 105 L543 106 L537 106 L536 107 L533 107 L532 108 L527 109 L524 111 L520 112 L514 117 L510 119 L500 129 L499 128 L499 124 L498 123 L498 111ZM225 138 L225 139 L213 153 L201 177 L201 180 L200 181 L198 191 L197 192 L196 205 L195 206 L195 227 L196 228 L197 242 L198 243 L198 246 L199 247 L199 250 L200 251 L202 259 L214 281 L222 290 L222 291 L229 298 L247 311 L255 315 L257 315 L262 318 L264 318 L268 320 L271 320 L275 322 L278 322 L279 323 L295 324 L296 325 L304 325 L305 324 L319 323 L320 322 L323 322 L324 321 L330 320 L333 318 L338 317 L354 308 L370 293 L372 294 L372 317 L425 317 L425 111 L373 111 L372 112 L372 134 L370 135 L355 121 L336 111 L334 111 L327 108 L324 108 L319 106 L313 106 L312 105 L292 105 L291 106 L280 107 L279 108 L276 108 L272 110 L269 110 L268 111 L263 112 L249 119 L240 125ZM322 155 L323 156 L326 156 L327 157 L335 159 L348 167 L356 175 L359 181 L361 183 L366 195 L367 205 L368 206 L367 222 L366 223 L365 230 L361 240 L359 242 L354 251 L345 260 L335 267 L322 272 L317 272 L316 273 L298 273 L297 272 L289 271 L286 269 L284 269 L271 261 L265 255 L259 247 L254 237 L254 235 L252 231 L252 228 L251 227 L251 205 L252 204 L252 200 L253 199 L255 191 L259 183 L265 175 L271 169 L279 163 L289 158 L291 158 L295 156 L298 156 L299 155 L309 155 L310 154ZM1605 36 L1604 37 L1599 37 L1598 38 L1589 39 L1584 41 L1580 41 L1575 43 L1571 43 L1570 44 L1566 44 L1565 45 L1554 47 L1554 51 L1553 52 L1553 69 L1554 70 L1554 79 L1553 80 L1553 82 L1554 83 L1553 107 L1551 109 L1527 109 L1527 157 L1549 157 L1553 159 L1553 195 L1554 196 L1554 203 L1553 204 L1553 216 L1554 217 L1554 225 L1553 226 L1553 255 L1554 256 L1554 265 L1555 266 L1556 275 L1557 276 L1559 284 L1564 294 L1575 307 L1582 312 L1594 318 L1596 318 L1600 320 L1603 320 L1604 321 L1616 322 L1617 323 L1637 322 L1638 321 L1642 321 L1643 320 L1650 319 L1651 318 L1659 316 L1661 314 L1660 313 L1661 311 L1661 266 L1660 265 L1660 262 L1652 265 L1649 265 L1644 267 L1640 267 L1639 268 L1627 267 L1620 264 L1613 257 L1610 251 L1610 247 L1609 246 L1609 159 L1612 157 L1663 157 L1663 109 L1651 109 L1650 108 L1615 109 L1614 108 L1610 108 L1609 107 L1609 39 L1608 38 L1608 36ZM238 0 L227 0 L226 1 L220 1 L219 0 L209 0 L208 1 L206 0 L179 0 L178 1 L170 1 L169 0 L166 0 L165 1 L148 1 L147 0 L82 0 L81 1 L77 1 L76 0 L69 0 L68 1 L1 0 L0 1 L0 317 L54 317 L55 318 L56 317 L65 317 L65 185 L66 184 L169 184 L170 183 L180 183 L180 124 L67 124 L65 122 L65 62 L67 60 L239 60 L239 1Z'
E = lambda s: html.escape(str(s), quote=True)
SERIF = "Fraunces, Georgia, 'Times New Roman', serif"
SANS = "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
TH = {  # bg, ink, muted, accent, accent2, line  (Famevest blue #002581 and cream #E7E1D7)
    "dark":  ("#002581", "#F4EFE7", "#B9C5E8", "#E7E1D7", "#7E93D3", "#2D4BA3"),
    "sand":  ("#E7E1D7", "#0F1222", "#5F5B55", "#002581", "#9DAEDC", "#D3CBBE"),
    "sage":  ("#DCE3F1", "#0F1222", "#4F5B7C", "#002581", "#9DAEDC", "#C3CDE5"),
    "lilac": ("#F4F0E9", "#0F1222", "#5F5B55", "#002581", "#A7B6E0", "#DDD6CB"),
}

def money(v, unit):
    if unit == "m":  return f"${v:,.0f}m" if v < 1000 else f"${v/1000:g}bn"
    if unit == "k":  return f"${v/1000:g}m" if v >= 1000 else f"${v:,.0f}k"
    return f"${v:,.0f}"

def frame(t, label, inner, fine):
    bg, ink, mu, ac, ac2, ln = TH[t]
    return (f'<svg viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg" role="img" preserveAspectRatio="xMidYMid meet">'
            f'<rect width="1200" height="630" fill="{bg}"/>'
            f'<text x="64" y="84" font-family="{SANS}" font-size="20" font-weight="700" letter-spacing="2.4" fill="{ac}">{E(label.upper())}</text>'
            f'<g transform="translate({1136 - 26 * WM_W / WM_H:.1f} 62) scale({26 / WM_H:.5f})"><path fill="{ink}" fill-rule="evenodd" d="{WM_PATH}"/></g>'
            f'{inner}<g class="fine"><text x="64" y="590" font-family="{SANS}" font-size="17" fill="{mu}">{E(fine)}</text></g></svg>')

def hstack(t, label, title, rows, segs, unit, fine, totals=None):
    bg, ink, mu, ac, ac2, ln = TH[t]
    cols = [ac, ac2, ink if t != "dark" else "#7d756d"][:len(segs)]
    if len(segs) == 3: cols = [ac2, ac, ink if t != "dark" else "#f7f3ee"]
    mx = max(sum(r[1]) for r in rows); x0, w = 64, 900
    out = [f'<text x="64" y="150" font-family="{SERIF}" font-size="46" font-weight="600" letter-spacing="-1.2" fill="{ink}">{E(title)}</text>']
    top, gap = 218, (150 if len(rows) == 2 else 104)
    for i, (name, vals) in enumerate(rows):
        y = top + i * gap
        out.append(f'<text x="{x0}" y="{y}" font-family="{SANS}" font-size="21" font-weight="600" fill="{ink}">{E(name)}</text>')
        x = x0
        for j, v in enumerate(vals):
            bw = v / mx * w
            out.append(f'<rect x="{x:.1f}" y="{y+14}" width="{max(bw-3,2):.1f}" height="46" rx="6" fill="{cols[j]}"/>')
            x += bw
        tot = totals[i] if totals else money(sum(vals), unit)
        out.append(f'<text x="{x+14:.1f}" y="{y+46}" font-family="{SANS}" font-size="21" font-weight="700" fill="{ink}">{E(tot)}</text>')
    lx = 64; ly = top + len(rows) * gap + 6
    leg = []
    for j, s in enumerate(segs):
        leg.append(f'<rect x="{lx}" y="{ly-14}" width="16" height="16" rx="4" fill="{cols[j]}"/><text x="{lx+24}" y="{ly}" font-family="{SANS}" font-size="18" fill="{mu}">{E(s)}</text>')
        lx += 48 + len(s) * 9.6
    out.append('<g class="fine">' + "".join(leg) + "</g>")
    return frame(t, label, "".join(out), fine)

def vbars(t, label, title, bars, unit, line, fine):
    bg, ink, mu, ac, ac2, ln = TH[t]
    mx = max(max(v for _, v in bars), line[1]) * 1.12; base, h, x0 = 505, 280, 120
    out = [f'<text x="64" y="150" font-family="{SERIF}" font-size="46" font-weight="600" letter-spacing="-1.2" fill="{ink}">{E(title)}</text>']
    bw, gap = 170, 110
    for i, (name, v) in enumerate(bars):
        x = x0 + i * (bw + gap); bh = v / mx * h
        out.append(f'<rect x="{x}" y="{base-bh:.1f}" width="{bw}" height="{bh:.1f}" rx="8" fill="{ac if v >= line[1] else ac2}"/>')
        out.append(f'<text x="{x+bw/2}" y="{base-bh-14:.1f}" text-anchor="middle" font-family="{SANS}" font-size="22" font-weight="700" fill="{ink}">{money(v, unit)}</text>')
        out.append(f'<text x="{x+bw/2}" y="{base+30}" text-anchor="middle" font-family="{SANS}" font-size="18" fill="{mu}">{E(name)}</text>')
    ly = base - line[1] / mx * h
    out.append(f'<line x1="90" x2="1000" y1="{ly:.1f}" y2="{ly:.1f}" stroke="{ink}" stroke-width="2.5" stroke-dasharray="9 8"/>')
    out.append(f'<text x="1010" y="{ly+7:.1f}" font-family="{SANS}" font-size="20" font-weight="700" fill="{ink}">{E(line[0])}</text>')
    return frame(t, label, "".join(out), fine)

def spokes(t, label, title, center, nodes, fine):
    bg, ink, mu, ac, ac2, ln = TH[t]
    cx, cy, r = 820, 370, 190
    out = [f'<text x="64" y="150" font-family="{SERIF}" font-size="46" font-weight="600" letter-spacing="-1.2" fill="{ink}">{E(title[0])}</text>',
           f'<text x="64" y="206" font-family="{SERIF}" font-size="46" font-weight="600" letter-spacing="-1.2" fill="{ac}">{E(title[1])}</text>' if len(title) > 1 else ""]
    out.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{ln}" stroke-width="2" stroke-dasharray="4 8"/>')
    n = len(nodes)
    pts = [(cx + r * math.cos(-math.pi / 2 + i * 2 * math.pi / n), cy + r * math.sin(-math.pi / 2 + i * 2 * math.pi / n)) for i in range(n)]
    for (x, y) in pts: out.append(f'<line x1="{cx}" y1="{cy}" x2="{x:.1f}" y2="{y:.1f}" stroke="{ln}" stroke-width="2.5"/>')
    out.append(f'<circle cx="{cx}" cy="{cy}" r="70" fill="{ac}"/><text x="{cx}" y="{cy+8}" text-anchor="middle" font-family="{SANS}" font-size="22" font-weight="700" fill="{bg}">{E(center)}</text>')
    for (x, y), name in zip(pts, nodes):
        tw = len(name) * 11 + 34
        out.append(f'<rect x="{x-tw/2:.1f}" y="{y-24:.1f}" width="{tw}" height="48" rx="24" fill="{bg}" stroke="{ink}" stroke-width="2"/>'
                   f'<text x="{x:.1f}" y="{y+7:.1f}" text-anchor="middle" font-family="{SANS}" font-size="19" font-weight="600" fill="{ink}">{E(name)}</text>')
    return frame(t, label, "".join(out), fine)

def columns(t, label, title, cols, fine):
    bg, ink, mu, ac, ac2, ln = TH[t]
    out = [f'<text x="64" y="150" font-family="{SERIF}" font-size="46" font-weight="600" letter-spacing="-1.2" fill="{ink}">{E(title)}</text>']
    w = (1200 - 128 - 2 * 28) / len(cols)
    for i, (head, body) in enumerate(cols):
        x = 64 + i * (w + 28)
        out.append(f'<rect x="{x:.1f}" y="210" width="{w:.1f}" height="320" rx="20" fill="none" stroke="{ln}" stroke-width="2"/>')
        out.append(f'<text x="{x+28:.1f}" y="272" font-family="{SERIF}" font-size="54" font-weight="600" fill="{ac}">{i+1}</text>')
        for k, line in enumerate(wrap(head, 20)):
            out.append(f'<text x="{x+28:.1f}" y="{330+k*32}" font-family="{SANS}" font-size="25" font-weight="700" fill="{ink}">{E(line)}</text>')
        for k, line in enumerate(wrap(body, 30)):
            out.append(f'<g class="fine"><text x="{x+28:.1f}" y="{420+k*28}" font-family="{SANS}" font-size="19" fill="{mu}">{E(line)}</text></g>')
    return frame(t, label, "".join(out), fine)

def tiles(t, label, title, items, fine):
    bg, ink, mu, ac, ac2, ln = TH[t]
    out = [f'<text x="64" y="150" font-family="{SERIF}" font-size="46" font-weight="600" letter-spacing="-1.2" fill="{ink}">{E(title)}</text>']
    w = (1200 - 128 - 4 * 20) / 5
    for i, name in enumerate(items):
        x = 64 + i * (w + 20); hgt = 150 + i * 38
        out.append(f'<rect x="{x:.1f}" y="{520-hgt}" width="{w:.1f}" height="{hgt}" rx="18" fill="{ac if i % 2 == 0 else ac2}"/>')
        out.append(f'<text x="{x+22:.1f}" y="{520-hgt+52}" font-family="{SERIF}" font-size="40" font-weight="600" fill="{bg if i % 2 == 0 else ink}">{i+1}</text>')
        out.append(f'<text x="{x+22:.1f}" y="498" font-family="{SANS}" font-size="21" font-weight="700" fill="{bg if i % 2 == 0 else ink}">{E(name)}</text>')
    return frame(t, label, "".join(out), fine)

def wrap(s, n):
    out, cur = [], ""
    for w in s.split():
        if len(cur) + len(w) + 1 > n and cur: out.append(cur); cur = w
        else: cur = (cur + " " + w).strip()
    return out + ([cur] if cur else [])

# ---------------------------------------------------------------- per story
SPEC = {
 "fv-01": (lambda: spokes("dark", "Ownership", ("Same packaging,", "different interests."), "Company",
           ["Founder", "Shareholder", "Paid ambassador", "Licensing partner"], "Roles named in this article. A role does not establish an ownership stake."),
           "Diagram of the four roles this article distinguishes: founder, shareholder, paid ambassador and licensing partner, each connected to a company.",
           "The four relationships this story distinguishes."),
 "fv-02": (lambda: hstack("sand", "Illustrative model", "Same $1.2m in sales, different costs",
           [("Physical product", [660, 450, 90]), ("Subscription software", [240, 850, 110])],
           ["Direct costs", "Staff, marketing and other operating costs", "Operating profit"], "k",
           "Hypothetical annual figures (USD thousands) from this article. Not results of any named company."),
           "Stacked bar chart of the article's hypothetical model. Physical product: $660,000 direct costs, $450,000 operating costs, $90,000 operating profit. Subscription software: $240,000, $850,000 and $110,000. Both total $1.2 million in sales.",
           "The article's illustrative model, not company results."),
 "fv-03": (lambda: hstack("sage", "Illustrative outcome", "Identical launches, different years",
           [("Company A", [3000, 450]), ("Company B", [3000, 1650])], ["Launch sales", "Revenue from repeat orders"], "k",
           "Hypothetical: 100,000 units at $30 each at launch; one repeat unit per returning customer."),
           "Stacked bar chart of the article's hypothetical example. Company A: $3 million launch sales plus $450,000 from repeat orders, $3.45 million combined. Company B: $3 million plus $1.65 million, $4.65 million combined.",
           "The article's hypothetical launch example."),
 "fv-04": (lambda: columns("dark", "Investment approaches", "Three things an investor can underwrite",
           [("Company equity", "A specific operating business"), ("Creator enterprise financing", "A defined creator business or group of ventures"),
            ("Media or project financing", "Revenue rights tied to specified content or projects")],
           "Conceptual categories from this article, not the legal terms of any fund."),
           "Three panels naming the article's conceptual investment approaches: company equity, creator enterprise financing, and media or project financing.",
           "Conceptual categories from this article, not the terms of any fund."),
 "fv-05": (lambda: hstack("sand", "Announced deal terms, USD", "How much of the price was conditional",
           [("rhode / e.l.f. Beauty, 2025", [800, 200]), ("Casamigos / Diageo, 2017", [700, 300]), ("Aviation Gin and Davos Brands / Diageo, 2020", [335, 275])],
           ["Initial or at closing", "Conditional, up to"], "m",
           "Announced terms. Aviation covers the wider transaction. The Ringer's price was not disclosed in the cited source.",
           totals=["up to $1bn", "up to $1bn", "up to $610m"]),
           "Stacked bar chart of announced deal terms in USD millions. rhode: $800 million at closing plus up to $200 million conditional. Casamigos: $700 million initial plus up to $300 million. Aviation Gin and Davos Brands: $335 million initial plus up to $275 million.",
           "Announced terms as cited in this story, in USD."),
 "fv-06": (lambda: hstack("lilac", "Hypothetical monthly model", "Contribution before fixed costs",
           [("Entertainment creator, 10,000,000 followers", [10000]), ("Specialist creator, 100,000 followers", [75000])],
           ["Monthly contribution"], "", "Scenario from this article, not industry averages or estimates for real creators."),
           "Bar chart of the article's hypothetical model: an entertainment creator with 10 million followers generates $10,000 monthly contribution; a specialist creator with 100,000 followers generates $75,000.",
           "The article's hypothetical scenario."),
 "fv-07": (lambda: spokes("sage", "Who does what", ("A company is a network,", "not a single face."), "Company",
           ["Co-founder", "Executive", "Investor", "Ambassador"], "Roles named in this article. A title alone does not reveal equity."),
           "Diagram of a company connected to four roles named in the article: co-founder, executive, investor and ambassador.",
           "Roles this story distinguishes."),
 "fv-08": (lambda: vbars("lilac", "Hypothetical stake at 7.5%", "What the stake pays at exit",
           [("$5m exit", 375), ("$10m exit", 750), ("$20m exit", 1500)], "k", ("$1m cash", 1000),
           "Hypothetical: 10% diluted to 7.5%, sale in five years, taxes excluded. Not a recommendation."),
           "Bar chart of the article's hypothetical stake. At a $5 million exit the creator receives $375,000; at $10 million, $750,000; at $20 million, $1.5 million. A dashed line marks the $1 million cash offer.",
           "The article's hypothetical scenario."),
 "fv-09": (lambda: spokes("dark", "Beyond the channel", ("From one channel", "to many formats."), "Channel",
           ["Live tours", "Retail plans", "Streaming app", "Podcast network", "Paid subscription"], "Expansions documented in this article's sources for Dude Perfect, The Ringer and Sidemen."),
           "Diagram of a channel connected to the formats the article documents: live tours, retail, a streaming app, a podcast network and a paid subscription.",
           "Formats documented in this story."),
 "fv-10": (lambda: tiles("sand", "2027 outlook", "Five areas to watch in 2027",
           ["Advertising", "Consumer brands", "Software", "Investors", "Media"], "The five sections of this outlook. Not a forecast of 2027 totals."),
           "Five numbered panels for the outlook's sections: advertising, consumer brands, software, investors and media.",
           "The five areas this outlook covers."),
}

def svg(a, compact=False):
    fn, alt, _ = SPEC[a["id"]]
    s = fn()
    s = s.replace('role="img"', f'role="img" aria-label="{E(alt)}"', 1)
    if compact: s = re.sub(r'<g class="fine">.*?</g>', "", s)
    return s

def caption(a): return SPEC[a["id"]][2]
def alt(a): return SPEC[a["id"]][1]

def write_svgs(d, arts):
    d.mkdir(parents=True, exist_ok=True)
    for a in arts: (d / f"{a['slug']}.svg").write_text(svg(a))
