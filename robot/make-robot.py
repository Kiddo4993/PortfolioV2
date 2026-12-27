# Builds a stylised VEX V5 robot and exports robot/robot.glb for the portfolio's Robots chapter.
# Run: /Applications/Blender.app/Contents/MacOS/Blender -b -P robot/make-robot.py
# Everything is made of primitives so the file stays small; parts the page animates are named
# and pivot where they turn: SM_Wheel_* (spin about X), PV_Arm (lift about X).
import bpy, bmesh, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
IN = 0.0254  # VEX parts are in inches

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def col(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or scene.collection).children.link(c)
    return c
ROOT = col("COL_Robot")

def mat(name, rgb, metal=0.0, rough=0.5, emit=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = 1.6
    return m

ALU = mat("M_Aluminium", (0.80, 0.81, 0.83), 1.0, 0.32)
HOLE = mat("M_Hole", (0.03, 0.03, 0.035), 0.0, 0.8)
PLASTIC = mat("M_Plastic", (0.025, 0.025, 0.028), 0.0, 0.45)
RUBBER = mat("M_Rubber", (0.10, 0.10, 0.11), 0.0, 0.85)
RED = mat("M_Cartridge_Red", (0.78, 0.06, 0.05), 0.0, 0.35)
BLUE = mat("M_Cartridge_Blue", (0.05, 0.22, 0.85), 0.0, 0.35)
GREY = mat("M_Hub", (0.42, 0.43, 0.46), 0.6, 0.4)
BRASS = mat("M_Standoff", (0.78, 0.60, 0.26), 1.0, 0.35)
SCREEN = mat("M_Screen", (0.01, 0.02, 0.05), 0.0, 0.2, emit=(0.05, 0.16, 0.42))
LABEL = mat("M_ScreenText", (0.9, 0.9, 0.95), 0.0, 0.3, emit=(0.85, 0.88, 1.0))
FLEX = mat("M_FlexWheel", (0.10, 0.55, 0.25), 0.0, 0.6)

def box(name, size, loc, m, parent=None, c=ROOT):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(m)
    move(o, c)
    if parent: o.parent = parent
    return o

def cyl(name, r, depth, loc, m, axis="X", verts=20, parent=None, c=ROOT):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc)
    o = bpy.context.object
    o.name = name
    if axis == "X": o.rotation_euler = (0, math.radians(90), 0)
    if axis == "Y": o.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(rotation=True)
    o.data.materials.append(m)
    move(o, c)
    if parent: o.parent = parent
    return o

def move(o, c):
    for old in o.users_collection: old.objects.unlink(o)
    c.objects.link(o)

def empty(name, loc, c=ROOT):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    c.objects.link(e)
    return e

def c_channel(name, length, loc, along="Y", up="Z", holes=True, c=ROOT, flip=1):
    """A 1x2x1 VEX C-channel: a web and two flanges, with the square hole pattern as dark insets."""
    w, h, t = 1.0 * IN, 2.0 * IN, 0.046 * IN * 2
    w *= flip  # flanges point the other way on the mirrored side
    parts = []
    L = length
    if along == "Y":
        web = box(name + "_web", (t, L, h), loc, ALU, c=c)
        f1 = box(name + "_f1", (abs(w), L, t), (loc[0] + w / 2, loc[1], loc[2] + h / 2), ALU, c=c)
        f2 = box(name + "_f2", (abs(w), L, t), (loc[0] + w / 2, loc[1], loc[2] - h / 2), ALU, c=c)
    elif along == "X":
        web = box(name + "_web", (L, t, h), loc, ALU, c=c)
        f1 = box(name + "_f1", (L, w, t), (loc[0], loc[1] + w / 2, loc[2] + h / 2), ALU, c=c)
        f2 = box(name + "_f2", (L, w, t), (loc[0], loc[1] + w / 2, loc[2] - h / 2), ALU, c=c)
    else:  # vertical
        web = box(name + "_web", (t, h, L), loc, ALU, c=c)
        f1 = box(name + "_f1", (abs(w), t, L), (loc[0] + w / 2, loc[1] + h / 2, loc[2]), ALU, c=c)
        f2 = box(name + "_f2", (abs(w), t, L), (loc[0] + w / 2, loc[1] - h / 2, loc[2]), ALU, c=c)
    parts += [web, f1, f2]
    if holes:
        n = int(L / (0.5 * IN)) - 1
        s = 0.18 * IN
        for row in (-0.5, 0.5):
            for k in range(n):
                off = -L / 2 + (k + 1) * 0.5 * IN
                if along == "Y":
                    p = (loc[0] - flip * (t / 2 + 0.0004), loc[1] + off, loc[2] + row * IN * 0.5)
                    parts.append(box(f"{name}_h{row}_{k}", (0.001, s, s), p, HOLE, c=c))
                elif along == "X":
                    p = (loc[0] + off, loc[1] - t / 2 - 0.0004, loc[2] + row * IN * 0.5)
                    parts.append(box(f"{name}_h{row}_{k}", (s, 0.001, s), p, HOLE, c=c))
                else:
                    p = (loc[0] - flip * (t / 2 + 0.0004), loc[1] + row * IN * 0.5, loc[2] + off)
                    parts.append(box(f"{name}_h{row}_{k}", (0.001, s, s), p, HOLE, c=c))
    return join(parts, name)

def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    return o

def omni(name, loc, side):
    """A 4 in omni wheel: a plastic hub and two staggered rows of rubber rollers. Origin = hub centre."""
    r = 2.0 * IN
    parts = [cyl(name + "_hub", r * 0.78, 0.9 * IN, (0, 0, 0), PLASTIC, verts=24),
             cyl(name + "_cap", r * 0.32, 1.05 * IN, (0, 0, 0), GREY, verts=16)]
    for row, dx in ((0, -0.22 * IN), (1, 0.22 * IN)):
        for k in range(10):
            a = (k + row * 0.5) / 10 * math.tau
            ro = cyl(f"{name}_roller{row}_{k}", 0.24 * IN, 0.85 * IN, (0, 0, 0), RUBBER, axis="Y", verts=10)
            # lie the roller along the rim's tangent, then push it out to the rim
            ro.rotation_euler = (a + math.pi / 2, 0, 0)
            ro.location = (dx, math.cos(a) * r * 0.9, math.sin(a) * r * 0.9)
            bpy.ops.object.select_all(action="DESELECT"); ro.select_set(True)
            bpy.context.view_layer.objects.active = ro
            bpy.ops.object.transform_apply(location=True, rotation=True)
            parts.append(ro)
    w = join(parts, name)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")  # cursor sits at the world origin = the hub
    w.location = loc
    return w

def motor(name, loc, cap, facing=1):
    """A V5 Smart Motor: black body with the coloured gear cartridge on its face."""
    body = box(name, (1.1 * IN, 2.2 * IN, 2.0 * IN), loc, PLASTIC)
    capo = cyl(name + "_cart", 0.62 * IN, 0.12 * IN, (loc[0] + facing * 0.58 * IN, loc[1] + 0.25 * IN, loc[2]), cap, verts=20)
    return join([body, capo], name)

# ---------- drivetrain ----------
TRACK = 12.5 * IN   # rail spacing
LEN = 15.0 * IN
Z = 2.3 * IN        # rail centre height
for side, sx in (("L", -1), ("R", 1)):
    c_channel(f"SM_Rail_{side}", LEN, (sx * TRACK / 2, 0, Z), flip=-sx)
for name, y in (("Front", LEN / 2 - 0.5 * IN), ("Mid", -1.0 * IN), ("Back", -LEN / 2 + 0.5 * IN)):
    c_channel(f"SM_Cross_{name}", TRACK - 0.4 * IN, (0, y, Z - 0.3 * IN), along="X", holes=name != "Mid")

for side, sx in (("L", -1), ("R", 1)):
    for end, sy in (("F", 1), ("B", -1)):
        omni(f"SM_Wheel_{end}{side}", (sx * (TRACK / 2 + 1.0 * IN), sy * (LEN / 2 - 1.5 * IN), 2.0 * IN), sx)
        motor(f"SM_Motor_{end}{side}", (sx * (TRACK / 2 - 1.6 * IN), sy * (LEN / 2 - 2.6 * IN), Z), BLUE, facing=-sx)

# ---------- brain, battery, standoffs ----------
DECK = Z + 1.6 * IN
for x in (-3.2, 3.2):
    for y in (-3.6, 1.6):
        cyl(f"SM_Standoff_{x}_{y}", 0.16 * IN, 1.4 * IN, (x * IN, y * IN, DECK - 0.6 * IN), BRASS, axis="Z", verts=6)
box("SM_Plate", (8.0 * IN, 7.0 * IN, 0.09 * IN), (0, -1.0 * IN, DECK + 0.1 * IN), ALU)
brain = box("SM_Brain", (4.6 * IN, 3.6 * IN, 1.0 * IN), (0, -1.6 * IN, DECK + 0.65 * IN), PLASTIC)
box("SM_Brain_Screen", (3.9 * IN, 2.6 * IN, 0.02 * IN), (0, -1.75 * IN, DECK + 1.16 * IN), SCREEN)
bpy.ops.object.text_add(location=(0, -1.75 * IN, DECK + 1.18 * IN))
txt = bpy.context.object
txt.data.body = "77174A"
txt.data.align_x = "CENTER"; txt.data.align_y = "CENTER"
txt.data.size = 0.85 * IN
txt.data.extrude = 0.0
bpy.ops.object.convert(target="MESH")
txt.name = "SM_Brain_Text"
txt.data.materials.append(LABEL)
move(txt, ROOT)
box("SM_Battery", (2.4 * IN, 4.8 * IN, 1.5 * IN), (0, -5.6 * IN, Z + 0.4 * IN), PLASTIC)
box("SM_Battery_Band", (2.45 * IN, 0.5 * IN, 1.55 * IN), (0, -5.6 * IN, Z + 0.4 * IN), RED)

# ---------- lift: two towers, an arm on a pivot, and a flex-wheel intake ----------
TOWER_Y = -2.8 * IN
TOWER_H = 11.0 * IN
for side, sx in (("L", -1), ("R", 1)):
    c_channel(f"SM_Tower_{side}", TOWER_H, (sx * (TRACK / 2 - 1.4 * IN), TOWER_Y, Z + TOWER_H / 2), along="Z", flip=-sx)
    motor(f"SM_LiftMotor_{side}", (sx * (TRACK / 2 - 2.9 * IN), TOWER_Y - 1.4 * IN, Z + TOWER_H - 1.6 * IN), RED, facing=-sx)
cyl("SM_Tower_Axle", 0.12 * IN, TRACK - 1.0 * IN, (0, TOWER_Y, Z + TOWER_H - 0.6 * IN), GREY, verts=8)

PIVOT = (0, TOWER_Y, Z + TOWER_H - 0.6 * IN)
ARM = 12.5 * IN
arm_parts = []
for side, sx in (("L", -1), ("R", 1)):
    arm_parts.append(c_channel(f"SM_Arm_{side}", ARM, (sx * (TRACK / 2 - 2.4 * IN), TOWER_Y + ARM / 2, Z + TOWER_H - 0.6 * IN), holes=True, flip=sx))
iy = TOWER_Y + ARM - 0.6 * IN
iz = Z + TOWER_H - 1.6 * IN
arm_parts.append(cyl("SM_Intake_Axle", 0.12 * IN, TRACK - 3.4 * IN, (0, iy, iz), GREY, verts=8))
for k, x in enumerate((-3.6, -1.2, 1.2, 3.6)):
    arm_parts.append(cyl(f"SM_Flex_{k}", 1.3 * IN, 0.9 * IN, (x * IN, iy, iz), FLEX, verts=14))
arm_parts.append(box("SM_Intake_Plate", (TRACK - 3.4 * IN, 0.09 * IN, 3.0 * IN), (0, iy - 1.6 * IN, iz - 0.2 * IN), ALU))
arm = join(arm_parts, "PV_Arm")
scene.cursor.location = PIVOT
bpy.ops.object.origin_set(type="ORIGIN_CURSOR")  # the arm turns about the tower axle
scene.cursor.location = (0, 0, 0)
arm.rotation_euler = (math.radians(-30), 0, 0)  # resting: intake down near the floor

# ---------- tidy ----------
for o in ROOT.objects:
    if o.type == "MESH":
        o.data.shade_flat() if hasattr(o.data, "shade_flat") else None
tris = sum(len(o.data.polygons) for o in ROOT.objects if o.type == "MESH")
print("objects", len([o for o in ROOT.objects]), "faces", tris)

# ---------- preview render for QA and the storyboard ----------
bpy.ops.object.camera_add(location=(0.62, 0.78, 0.52))
cam = bpy.context.object
target = empty("TGT", (0, 0.02, 0.17))
tc = cam.constraints.new("TRACK_TO"); tc.target = target; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"
cam.data.lens = 50
scene.camera = cam
bpy.ops.object.light_add(type="AREA", location=(0.6, -0.4, 1.0)); bpy.context.object.data.energy = 220; bpy.context.object.data.size = 1.2
bpy.ops.object.light_add(type="AREA", location=(-0.8, 0.6, 0.6)); bpy.context.object.data.energy = 90; bpy.context.object.data.size = 1.5
world = bpy.data.worlds.new("W"); scene.world = world; world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.18, 0.17, 0.16, 1)
scene.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE_NEXT"
scene.render.resolution_x, scene.render.resolution_y = 1200, 900
scene.render.film_transparent = True
scene.render.filepath = os.path.join(HERE, "preview.png")
bpy.ops.render.render(write_still=True)

# ---------- export (the camera, lights and target stay out) ----------
for o in (cam, target): o.select_set(False)
bpy.ops.object.select_all(action="DESELECT")
for o in ROOT.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, "robot.glb"), export_format="GLB", use_selection=True,
                          export_apply=True, export_yup=True, export_draco_mesh_compression_enable=False)
print("exported", os.path.getsize(os.path.join(HERE, "robot.glb")))
