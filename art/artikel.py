# Gambar artikel, satu gaya dengan banner.py. blender -b --python artikel.py -- <1..6> <out.png> [scale%]
import os
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "banner.py"), encoding="utf-8").read()
exec(compile(src[:src.index("if N==1:")], "banner.py", "exec"))   # pakai alat dan cahaya yang sama

S.render.resolution_x = 1200; S.render.resolution_y = 750; C.samples = 28; S.render.threads = 4
co.location = (3, -13.5, 2.7); co.rotation_euler = (Vector((3, 0, 1.55)) - co.location).to_track_quat("-Z", "Y").to_euler(); cam.lens = 78
R = math.radians
cream = mat("cr", "f6e7cc", .45); dark = mat("dk", "1b1c22", .3, .5); ink = mat("ink", "2b2d36", .6); red = mat("rd", "e0523f", .4)
mint = mat("mint", "6fd6a4", .4); grey = mat("gr", "cfc6b4", .6); blue = mat("bl", "2f9dff", .1, .3); steel = mat("st", "c9ced8", .22, 1); plate = mat("pl", "f0bb55", .5)
FONT = bpy.data.fonts.load("C:/Windows/Fonts/bahnschrift.ttf")

def text(s, m, size, loc, parent=None, depth=.03):
    c = bpy.data.curves.new("t", "FONT"); c.body = s; c.font = FONT; c.size = size; c.extrude = depth; c.bevel_depth = .006; c.align_x = "CENTER"; c.align_y = "CENTER"
    c.materials.append(m); o = bpy.data.objects.new("t", c); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (R(90), 0, 0); o.parent = parent; return o
def on(parent, m, size, x, z, y=-.08, r=.03):
    d = box(m, size, (0, 0, 0), r=r); d.parent = parent; d.location = (x, y, z); return d
def tube(pts, rad, m, cyc=False):
    c = bpy.data.curves.new("tb", "CURVE"); c.dimensions = "3D"; c.bevel_depth = rad; c.bevel_resolution = 8; c.use_fill_caps = True
    sp = c.splines.new("POLY"); sp.points.add(len(pts) - 1); sp.use_cyclic_u = cyc
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    c.materials.append(m); o = bpy.data.objects.new("tb", c); S.collection.objects.link(o); o.data.splines[0].use_smooth = True; return o
def phone(x, z, tilt, turn, y=0):
    p = box(dark, (1.7, .17, 3.0), (x, y, z), (R(-6), R(tilt), R(turn)), .18); on(p, cream, (1.52, .05, 2.82), 0, 0, -.075, .12); return p
def qr(p, x0, z0, st, y, seed=3):
    random.seed(seed); n = 11
    for i in range(n):
        for j in range(n):
            dd = min(max(abs(i - a), abs(j - b)) for a, b in [(1, 1), (1, 9), (9, 9)])
            if dd <= 1 or (dd > 2 and random.random() < .5): on(p, ink, (st * .92, .03, st * .92), x0 + (i - 5) * st, z0 + (j - 5) * st, y, .01)
def light(warm="fff1dc", rim="cfe2ff"):
    area((-3, -7, 7), 4, 950, warm); area((8.5, -4, 5), 2.5, 600); area((3, 2.6, 6.5), 3, 420, rim)

if N == 1:   # User ID: profil di HP, nomor ID menonjol
    backdrop("2f5f93"); p = phone(3, 1.62, 4, -10)
    for r, m, y in [(.34, blue, -.12), (.13, cream, -.17)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=.06); o = bpy.context.object; o.data.materials.append(m); o.rotation_euler = (R(90), 0, 0); o.parent = p; o.location = (0, y, .82 if m is blue else .9)
    on(p, cream, (.4, .05, .15), 0, .68, -.17, .06)
    on(p, ink, (.8, .04, .1), 0, .3, -.11); on(p, grey, (.5, .04, .08), 0, .13, -.11)
    for z in (-.85, -1.05): on(p, grey, (1.1, .04, .09), 0, z, -.11)
    c = box(plate, (3.0, .16, .86), (3.1, -.75, 1.15), (R(-6), R(-4), R(-6)), .12)
    text("12345678", ink, .42, (-.33, -.1, 0), c); on(c, ink, (.78, .05, .54), .99, 0, -.08, .08); text("1234", cream, .28, (.99, -.12, 0), c, .015)
    gem(DEEP, (5.0, .1, 2.5), (1, .3, .5), .34); gem(ICE, (1.05, .1, 2.3), (1.1, -.3, .6), .26); gem(DEEP, (4.85, -.9, .3), (.6, .5, .2), .3)
    light()
if N == 2:   # Gabungan paket: 240 + 5 + 5
    backdrop("d99a3a")
    b = box(cream, (1.55, 1.1, .8), (1.75, 0, .4), r=.1); text("240", ink, .46, (0, -.57, 0), b); gem(DEEP, (1.75, -.1, 1.75), (R(66), R(-12), .3), .92)
    for x in (3.75, 5.0):
        b = box(red, (.86, .9, .62), (x, -.1, .31), r=.09); text("5", cream, .4, (0, -.47, 0), b); gem(DEEP, (x, -.15, 1.08), (R(64), R(10), x), .44)
    for x in (2.93, 4.38):
        box(cream, (.42, .12, .13), (x, -.4, .85), r=.03); box(cream, (.13, .14, .42), (x, -.4, .85), r=.03)
    light()
if N == 3:   # Penipuan: gembok kena kail
    backdrop("8c2f3a")
    a = [(3, 0, 5.2), (3, 0, 3.55)] + [(3.0 - .0, 0, 3.5)] + [(3.42 - .42 * math.cos(t), 0, 2.95 - .42 * math.sin(t)) for t in [i * math.pi / 14 for i in range(0, 15)]] + [(3.84, 0, 3.2)]
    tube(a, .06, steel); bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=.13, depth=.34, location=(3.84, 0, 3.34)); bpy.context.object.data.materials.append(steel)
    k = [(3.42 + x, .0, z) for x, z in [(-.42, 1.7), (-.42, 2.15)] + [(-.42 * math.cos(t), 2.15 + .42 * math.sin(t)) for t in [i * math.pi / 14 for i in range(1, 14)]] + [(.42, 2.15), (.42, 1.7)]]
    tube(k, .1, steel)
    b = box(gold, (1.5, .55, 1.25), (3.42, 0, 1.18), r=.14)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.17, depth=.08, location=(3.42, -.29, 1.28), rotation=(R(90), 0, 0)); bpy.context.object.data.materials.append(ink)
    box(ink, (.13, .08, .42), (3.42, -.29, 1.03), r=.03)
    for i, x in enumerate((.75, 1.27, 1.79)):
        box(cream, (.44, .44, .44), (x, -.7 + i * .06, .22), (0, 0, R(-8 + i * 7)), .07)
        text("*", red, .5, (x, -.95 + i * .06, .14))
    box(red, (.62, .1, .62), (5.35, -.1, 1.9), (R(-6), R(45), R(-12)), .08); text("!", cream, .62, (5.33, -.2, 1.9))
    light(rim="ffc6b0")
if N == 4:   # Pesanan belum masuk: struk + jam
    backdrop("56468c")
    p = box(cream, (1.75, .08, 2.75), (2.35, 0, 1.5), (R(-6), R(-5), R(10)), .05)
    on(p, ink, (.9, .04, .15), -.25, 1.05, -.05)
    for i, z in enumerate((.65, .38, .11)): on(p, grey, (.75, .03, .09), -.32, z, -.045); on(p, grey, (.35, .03, .09), .48, z, -.045)
    on(p, plate, (1.35, .05, .36), 0, -.38, -.05, .08); text("INV-2048", ink, .26, (0, -.09, -.38), p, .01)
    for i in range(16): on(p, ink, (random.choice((.03, .06)), .03, .36), -.6 + i * .08, -.92, -.045, .005)
    for r, m, d, y in [(.98, gold, .3, 0), (.82, cream, .32, 0)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=d, location=(4.35, -.65 + y, 1.12), rotation=(R(90), 0, R(-12))); o = bpy.context.object; o.data.materials.append(m); q = o.modifiers.new("b", "BEVEL"); q.width = .04; q.segments = 4
    e = bpy.data.objects.new("jam", None); S.collection.objects.link(e); e.location = (4.35, -.65, 1.12); e.rotation_euler = (0, 0, R(-12))
    for i in range(12): t = i * math.pi / 6; d = on(e, ink, (.05, .04, .13), .66 * math.sin(t), .66 * math.cos(t), -.17, .01); d.rotation_euler = (0, t, 0)
    for ln, t, w in [(.36, R(-58), .09), (.54, R(35), .065)]: d = on(e, ink if w > .08 else red, (w, .05, ln), ln / 2 * math.sin(t), ln / 2 * math.cos(t), -.2, .02); d.rotation_euler = (0, t, 0)
    gem(DEEP, (5.15, .2, 2.75), (1, .3, .5), .3); gem(ICE, (.9, -.5, .32), (.6, .5, .2), .32)
    light(rim="d8ccff")
if N == 5:   # QRIS satu HP: QR keluar jadi screenshot
    backdrop("1f7362"); p = phone(2.2, 1.6, -4, 12, .2)
    on(p, mint, (1.2, .05, .34), 0, -1.05, -.11, .08); on(p, ink, (.8, .04, .1), 0, 1.08, -.11); qr(p, 0, .12, .115, -.11)
    c = box(cream, (1.7, .1, 2.0), (4.15, -.75, 1.45), (R(-5), R(8), R(-12)), .08); on(c, plate, (1.5, .04, 1.5), 0, .13, -.05, .05); qr(c, 0, .13, .122, -.085)
    on(c, ink, (.7, .03, .1), -.3, -.8, -.055)
    for x, z, a, b in [(-1, 1.18, 1, -1), (1, 1.18, -1, -1), (-1, -1.18, 1, 1), (1, -1.18, -1, 1)]:
        on(c, gold, (.42, .07, .08), x + a * .17, z, -.06, .02); on(c, gold, (.08, .07, .42), x, z + b * .17, -.06, .02)
    coin(gold, (.75, -.6, .32), (R(78), 0, .4), .32); coin(gold, (5.55, .4, 3.05), (1.2, .4, .3), .24)
    light(rim="baffe0")
if N == 6:   # Winrate: batang naik ke 60%
    backdrop("c25a35")
    for i, h in enumerate((.6, .95, 1.4, 2.0)):
        m = [cream, cream, plate, dark][i]; x = 1.3 + i * 1.0; b = box(m, (.78, .78, h), (x, 0, h / 2), r=.09)
    text("52%", ink, .32, (1.3, -.41, .3), depth=.01); text("60%", plate, .36, (4.3, -.41, 1.6), depth=.01)
    tube([(.95, -.62, 1.15), (1.95, -.62, 1.5), (2.75, -.62, 1.85), (3.62, -.62, 2.75)], .055, cream)
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=.17, depth=.36, location=(3.75, -.62, 2.89), rotation=(0, R(44), 0)); bpy.context.object.data.materials.append(cream)
    gem(DEEP, (4.35, 0, 2.52), (R(66), R(-10), .3), .5)
    coin(gold, (5.3, -.6, .36), (R(80), 0, -.4), .36); coin(gold, (.55, -.7, .09), (0, 0, 0), .34)
    light(rim="ffd9b0")
S.render.image_settings.file_format = "PNG"; S.render.filepath = os.path.abspath(OUT); bpy.ops.render.render(write_still=True)
