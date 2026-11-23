# The landing hero's two phones: lying on a table, angled toward each other, blank screens.
# The page draws the live screens over the render (ui/landing.js maps them onto the corners this prints).
# Run:  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P scripts/hero-phones.py -- [samples]
# Writes public/hero/phones.webp and prints the screen corners as fractions of the image.
import bpy, bmesh, json, math, os, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SAMPLES = int(ARGS[0]) if ARGS else 160
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "hero", "phones.webp")

# metres. A current flagship: thin even bezel, flat satin-titanium sides. The display has the SVG
# screen's proportions (280 x 606, corner radius 32).
SCREEN_W = 0.0688
SCREEN_H = SCREEN_W * 606 / 280
SCREEN_R = SCREEN_W * 32 / 280
BEZEL = 0.0013
PHONE_W, PHONE_H, PHONE_T = SCREEN_W + 2 * BEZEL, SCREEN_H + 2 * BEZEL, 0.0082
PHONE_R = SCREEN_R + BEZEL
SPREAD, TURN = 0.062, 12  # centre offset from the middle (m), turn toward each other (degrees)

for ob in list(bpy.data.objects): bpy.data.objects.remove(ob)
scene = bpy.context.scene


def material(name, color, metallic=0.0, rough=0.4, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat
    return m


def rounded_slab(name, w, h, t, r, z0, mat, rim=0.0):
    """A box w x h x t (bottom at z0) whose four vertical edges are rounded to radius r."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * h, v.co.z * t + z0 + t / 2))
    vertical = [e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) < 1e-9 and abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-9]
    bmesh.ops.bevel(bm, geom=vertical, offset=r, segments=18, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    if rim:
        mod = ob.modifiers.new("rim", "BEVEL")
        mod.width, mod.segments, mod.limit_method, mod.angle_limit = rim, 5, "ANGLE", math.radians(40)
    for poly in ob.data.polygons: poly.use_smooth = True
    return ob


def phone(name, body_mat, x, turn_deg, screen_r=SCREEN_R):
    phone_r = screen_r + BEZEL
    root = bpy.data.objects.new(name, None)
    scene.collection.objects.link(root)
    body = rounded_slab(name + "-body", PHONE_W, PHONE_H, PHONE_T - 0.0006, phone_r, 0, body_mat, rim=0.0004)
    glass = rounded_slab(name + "-glass", PHONE_W - 0.0003, PHONE_H - 0.0003, 0.0006, phone_r - 0.00015, PHONE_T - 0.0006, GLASS)
    screen = rounded_slab(name + "-screen", SCREEN_W, SCREEN_H, 0.00002, screen_r, PHONE_T + 0.00001, DISPLAY)
    button = rounded_slab(name + "-button", 0.0012, 0.016, 0.0028, 0.0005, PHONE_T / 2 - 0.0014, body_mat)
    button.location = (PHONE_W / 2 + 0.0003, 0.02, 0)
    for ob in (body, glass, screen, button): ob.parent = root
    root.location = (x, 0, 0)
    root.rotation_euler = (0, 0, math.radians(turn_deg))
    return screen


GLASS = material("glass", (0.004, 0.005, 0.006), rough=0.04, coat=1.0)
DISPLAY = material("display", (0.012, 0.016, 0.02), rough=0.08)
GRAPHITE = material("graphite", (0.045, 0.047, 0.05), metallic=1.0, rough=0.4)
SAGE = material("sage", (0.62, 0.68, 0.70), metallic=1.0, rough=0.3)  # light silver-blue

screen_a = phone("phone-a", GRAPHITE, -SPREAD, -TURN)
# the second phone is a squarer flagship: tighter corners (the page draws a hole-punch camera)
screen_b = phone("phone-b", SAGE, SPREAD, TURN, screen_r=SCREEN_W * 14 / 280)

# floor that only catches shadows; the page shows through everywhere else
bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, 0))
bpy.context.object.is_shadow_catcher = True

# light: a big soft key from the upper left, a dim rim from behind on the right
for loc, size, energy in (((-0.55, 0.15, 0.32), 0.8, 60), ((0.5, 0.4, 0.3), 0.6, 22), ((0, 0.5, 0.6), 1.2, 25)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    lt = bpy.context.object
    lt.data.size, lt.data.energy = size, energy
    lt.rotation_euler = (Vector((0, 0, 0.02)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
world = bpy.data.worlds.new("world"); scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.05, 0.06, 0.07, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6

# camera: from the viewer's side, looking down at the table
cam_data = bpy.data.cameras.new("cam"); cam_data.lens = 55
cam = bpy.data.objects.new("cam", cam_data); scene.collection.objects.link(cam); scene.camera = cam
el, dist, target = math.radians(62), 0.47, Vector((0, 0.004, 0))
cam.location = target + Vector((0, -math.cos(el) * dist, math.sin(el) * dist))
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

r = scene.render
r.engine = "CYCLES"
r.resolution_x, r.resolution_y = 2000, 1500
r.film_transparent = True
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"; prefs.get_devices()
    for d in prefs.devices: d.use = True
    scene.cycles.device = "GPU"
except Exception as err:
    print("GPU not available, CPU render:", err)

bpy.context.view_layer.update()


def project(co):
    u = world_to_camera_view(scene, cam, co)
    return u.x, 1 - u.y  # fractions of the full frame, y down


# crop the frame to the phones plus room for the shadow
pts = []
for ob in bpy.data.objects:
    if ob.type == "MESH" and not ob.is_shadow_catcher:
        pts += [project(ob.matrix_world @ Vector(c)) for c in ob.bound_box]
xs, ys = [p[0] for p in pts], [p[1] for p in pts]
m = 0.035
x0, x1, y0, y1 = max(0, min(xs) - m), min(1, max(xs) + m * 1.6), max(0, min(ys) - m), min(1, max(ys) + m * 1.8)
r.use_border, r.use_crop_to_border = True, True
r.border_min_x, r.border_max_x = x0, x1
r.border_min_y, r.border_max_y = 1 - y1, 1 - y0  # border is measured from the bottom


def corners(screen):
    z = PHONE_T + 0.00003
    out = []
    for lx, ly in ((-1, 1), (1, 1), (1, -1), (-1, -1)):  # top left, top right, bottom right, bottom left
        u, v = project(screen.matrix_world @ Vector((lx * SCREEN_W / 2, ly * SCREEN_H / 2, z - screen.parent.location.z)))
        out.append([round((u - x0) / (x1 - x0), 5), round((v - y0) / (y1 - y0), 5)])
    return out


r.image_settings.file_format = "WEBP"
r.image_settings.color_mode = "RGBA"
r.image_settings.quality = 82
r.filepath = os.path.abspath(OUT)
os.makedirs(os.path.dirname(r.filepath), exist_ok=True)
bpy.ops.render.render(write_still=True)
w, h = round(r.resolution_x * (x1 - x0)), round(r.resolution_y * (y1 - y0))
print("HERO " + json.dumps({"width": w, "height": h, "a": corners(screen_a), "b": corners(screen_b)}))
