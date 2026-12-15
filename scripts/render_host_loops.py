"""
Renders two reusable, seamless 6-second 3D Male Host A-Roll loops for @UMKMmenujuDigital:
  1. public/3d/host_closeup.mp4   (Close-up vibrant male creator talking & gesturing)
  2. public/3d/host_widedesk.mp4  (Wide cozy night desk shot — NO orange/Claude mascot!)

Once rendered once, these 3D A-Roll loops can be reused across Ep 01–15 and Radar UMKM
mixed with Whiteboard & Animated B-Roll cutaways in Remotion!
"""

import math
import os
import subprocess
import bpy
from mathutils import Vector

WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLEND_DIR = os.path.join(WORKSPACE, "blender")
OUT_3D_DIR = os.path.join(WORKSPACE, "public", "3d")
TMP_CLOSE = os.path.join(WORKSPACE, "output", "ep01-kaskus", "_tmp", "host_close_frames")
TMP_WIDE = os.path.join(WORKSPACE, "output", "ep01-kaskus", "_tmp", "host_wide_frames")
os.makedirs(BLEND_DIR, exist_ok=True)
os.makedirs(OUT_3D_DIR, exist_ok=True)
os.makedirs(TMP_CLOSE, exist_ok=True)
os.makedirs(TMP_WIDE, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.62, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def set_flat_shading(obj):
    if obj.type == "MESH":
        for poly in obj.data.polygons:
            poly.use_smooth = False


def add_mesh(op, name, location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1), mat=None, flat=True, **kwargs):
    op(**kwargs)
    obj = bpy.context.active_object
    obj.name = name
    obj.location = location
    obj.rotation_euler = rotation
    obj.scale = scale
    if mat:
        obj.data.materials.append(mat)
    if flat:
        set_flat_shading(obj)
    return obj


def build_clean_male_studio():
    clear_scene()
    scene = bpy.context.scene

    # Vibrant cinematic AgX Punchy color grading
    scene.view_settings.view_transform = "AgX"
    for look_name in ("AgX - Punchy", "AgX - High Contrast", "AgX - Medium High Contrast"):
        try:
            scene.view_settings.look = look_name
            break
        except Exception:
            pass
    scene.view_settings.exposure = 0.15

    # Vibrant Brand Materials
    mat_skin = make_mat("Skin", (0.82, 0.46, 0.30), roughness=0.68)
    mat_nose = make_mat("Nose", (0.64, 0.32, 0.20), roughness=0.72)
    mat_hair = make_mat("Hair", (0.025, 0.022, 0.028), roughness=0.65)
    mat_jacket = make_mat("JacketEmerald", (0.02, 0.48, 0.34), roughness=0.58)
    mat_jacket_trim = make_mat("JacketGoldTrim", (0.95, 0.66, 0.06), roughness=0.45, metallic=0.25)
    mat_shirt = make_mat("InnerTee", (0.05, 0.06, 0.08), roughness=0.82)
    mat_black = make_mat("BlackMatte", (0.02, 0.02, 0.025), roughness=0.40)
    mat_glasses = make_mat("GlassesGold", (0.88, 0.62, 0.12), roughness=0.28, metallic=0.75)
    mat_white = make_mat("WhiteEye", (1.0, 1.0, 1.0), roughness=0.15, emission=(1.0, 1.0, 1.0), emission_strength=0.6)
    mat_mouth = make_mat("MouthDark", (0.18, 0.06, 0.06), roughness=0.7)
    mat_desk = make_mat("DeskWood", (0.18, 0.10, 0.06), roughness=0.62)
    mat_mug = make_mat("MugGold", (0.94, 0.68, 0.10), roughness=0.35)
    mat_note = make_mat("StickyNote", (0.98, 0.56, 0.08), roughness=0.75)
    mat_pot = make_mat("PlantPot", (0.76, 0.72, 0.65), roughness=0.55)
    mat_leaf = make_mat("PlantLeaf", (0.06, 0.55, 0.22), roughness=0.60)
    mat_monitor_body = make_mat("MonitorBody", (0.05, 0.06, 0.08), roughness=0.45)
    mat_monitor_glow = make_mat("MonitorGlow", (0.06, 0.18, 0.38), roughness=0.2, emission=(0.14, 0.48, 1.0), emission_strength=2.8)
    mat_code_cyan = make_mat("CodeCyan", (0.20, 0.90, 1.0), emission=(0.20, 0.90, 1.0), emission_strength=4.0)
    mat_code_gold = make_mat("CodeGold", (1.0, 0.78, 0.15), emission=(1.0, 0.78, 0.15), emission_strength=4.2)
    mat_window_frame = make_mat("WindowFrame", (0.03, 0.04, 0.06), roughness=0.8)
    mat_wall = make_mat("DarkWall", (0.015, 0.028, 0.055), roughness=0.9)

    world = bpy.data.worlds.new("NightStudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.012, 0.025, 0.055, 1.0)
    bg.inputs["Strength"].default_value = 0.20

    # --- Clean Cozy Night Desk (NO Claude mascot!) ---
    add_mesh(bpy.ops.mesh.primitive_cube_add, "DeskTop", location=(0, -0.38, 0.0), scale=(1.7, 0.65, 0.05), mat=mat_desk)

    # Glowing Monitor on left
    mon_root = bpy.data.objects.new("MonitorRoot", None)
    scene.collection.objects.link(mon_root)
    mon_root.location = (-0.82, -0.34, 0.46)
    mon_root.rotation_euler = (0, 0, math.radians(-26))

    mon_stand = add_mesh(bpy.ops.mesh.primitive_cube_add, "MonStand", location=(0, 0.02, -0.34), scale=(0.05, 0.04, 0.16), mat=mat_monitor_body)
    mon_stand.parent = mon_root
    mon_base = add_mesh(bpy.ops.mesh.primitive_cube_add, "MonBase", location=(0, 0.0, -0.43), scale=(0.16, 0.12, 0.015), mat=mat_monitor_body)
    mon_base.parent = mon_root
    mon_frame = add_mesh(bpy.ops.mesh.primitive_cube_add, "MonFrame", location=(0, 0, 0), scale=(0.42, 0.03, 0.28), mat=mat_monitor_body)
    mon_frame.parent = mon_root
    mon_scr = add_mesh(bpy.ops.mesh.primitive_cube_add, "MonScreen", location=(0, -0.025, 0), scale=(0.38, 0.01, 0.24), mat=mat_monitor_glow)
    mon_scr.parent = mon_root
    for r in range(7):
        w = 0.09 + (r % 3) * 0.06
        m_bar = mat_code_gold if r == 3 else mat_code_cyan
        bar = add_mesh(
            bpy.ops.mesh.primitive_cube_add,
            f"CodeBar_{r}",
            location=(-0.18 + w * 0.6, -0.038, 0.16 - r * 0.052),
            scale=(w, 0.004, 0.014),
            mat=m_bar,
        )
        bar.parent = mon_root

    # Keyboard, Gold Coffee Mug, Sticky Notes & Clean Minimal Desk Plant on right
    add_mesh(bpy.ops.mesh.primitive_cube_add, "Keyboard", location=(-0.10, -0.44, 0.068), rotation=(0, 0, math.radians(3)), scale=(0.34, 0.11, 0.018), mat=mat_monitor_body)
    mug = add_mesh(bpy.ops.mesh.primitive_cylinder_add, "CoffeeMug", location=(-0.30, -0.60, 0.145), scale=(0.080, 0.080, 0.095), mat=mat_mug, vertices=10)
    mug_h = add_mesh(bpy.ops.mesh.primitive_torus_add, "MugHandle", location=(-0.21, -0.60, 0.145), rotation=(math.radians(90), 0, 0), scale=(0.046, 0.046, 0.046), mat=mat_mug, major_segments=10, minor_segments=6)
    mug_h.parent = mug
    add_mesh(bpy.ops.mesh.primitive_cube_add, "Sticky1", location=(0.08, -0.62, 0.054), rotation=(0, 0, math.radians(8)), scale=(0.08, 0.08, 0.004), mat=mat_note)
    # Minimal Low-Poly Potted Desk Plant on right
    add_mesh(bpy.ops.mesh.primitive_cylinder_add, "PlantPot", location=(0.44, -0.54, 0.12), scale=(0.075, 0.075, 0.075), mat=mat_pot, vertices=8)
    for l_idx, ang in enumerate((0, 72, 144, 216, 288)):
        rad = math.radians(ang)
        add_mesh(
            bpy.ops.mesh.primitive_ico_sphere_add,
            f"Leaf_{l_idx}",
            location=(0.44 + math.cos(rad) * 0.045, -0.54 + math.sin(rad) * 0.045, 0.24),
            rotation=(math.radians(24), 0, rad),
            scale=(0.045, 0.025, 0.085),
            mat=mat_leaf,
            subdivisions=1,
        )

    # --- Night Window + Vibrant Amber & Cyan Bokeh City Lights ---
    add_mesh(bpy.ops.mesh.primitive_plane_add, "BackWall", location=(0, 3.8, 1.4), rotation=(math.radians(90), 0, 0), scale=(5.0, 3.5, 1.0), mat=mat_wall)
    add_mesh(bpy.ops.mesh.primitive_cube_add, "WinBarV1", location=(-0.85, 2.2, 1.4), scale=(0.05, 0.05, 2.4), mat=mat_window_frame)
    add_mesh(bpy.ops.mesh.primitive_cube_add, "WinBarV2", location=(0.95, 2.2, 1.4), scale=(0.05, 0.05, 2.4), mat=mat_window_frame)
    add_mesh(bpy.ops.mesh.primitive_cube_add, "WinBarH1", location=(0.0, 2.2, 1.48), scale=(2.8, 0.05, 0.05), mat=mat_window_frame)

    bokeh_specs = [
        (-1.25, 3.3, 1.85, (1.0, 0.68, 0.12), 7.5, 0.09),
        (-0.62, 3.5, 2.02, (1.0, 0.52, 0.10), 7.0, 0.08),
        (-0.22, 3.4, 1.55, (0.15, 0.85, 1.0), 6.5, 0.075),
        (0.32, 3.6, 2.10, (1.0, 0.72, 0.14), 8.0, 0.10),
        (0.84, 3.4, 1.72, (1.0, 0.45, 0.08), 7.0, 0.08),
        (1.32, 3.5, 1.92, (0.20, 0.90, 1.0), 6.5, 0.09),
        (-1.05, 3.4, 1.15, (1.0, 0.62, 0.12), 7.0, 0.08),
        (-0.42, 3.5, 0.96, (0.20, 0.95, 0.72), 6.5, 0.075),
        (0.55, 3.4, 1.12, (1.0, 0.58, 0.10), 7.5, 0.09),
        (1.12, 3.5, 1.25, (1.0, 0.70, 0.15), 7.0, 0.08),
        (-0.82, 3.5, 0.58, (0.18, 0.82, 1.0), 6.5, 0.07),
        (0.18, 3.5, 0.76, (1.0, 0.55, 0.10), 7.0, 0.08),
    ]
    for idx, (bx, by, bz, col, strength, sz) in enumerate(bokeh_specs):
        m_b = make_mat(f"Bokeh_{idx}", col, emission=col, emission_strength=strength)
        add_mesh(bpy.ops.mesh.primitive_cube_add, f"CityLight_{idx}", location=(bx, by, bz), scale=(sz, 0.02, sz * 1.15), mat=m_b)

    # --- LOW-POLY 3D MALE CHARACTER ("RAKA") ---
    char_root = bpy.data.objects.new("CharRoot", None)
    scene.collection.objects.link(char_root)
    char_root.location = (0.04, 0.16, 0.0)

    torso = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "InnerTorso", location=(0, 0, 0.34), scale=(0.26, 0.19, 0.33), mat=mat_shirt, subdivisions=2)
    torso.parent = char_root
    j_left = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "JacketLeft", location=(-0.19, -0.02, 0.35), scale=(0.17, 0.19, 0.33), mat=mat_jacket, subdivisions=2)
    j_left.parent = char_root
    j_right = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "JacketRight", location=(0.19, -0.02, 0.35), scale=(0.17, 0.19, 0.33), mat=mat_jacket, subdivisions=2)
    j_right.parent = char_root
    col_l = add_mesh(bpy.ops.mesh.primitive_cube_add, "CollarL", location=(-0.085, -0.17, 0.40), rotation=(0, math.radians(-6), 0), scale=(0.022, 0.03, 0.22), mat=mat_jacket_trim)
    col_l.parent = char_root
    col_r = add_mesh(bpy.ops.mesh.primitive_cube_add, "CollarR", location=(0.085, -0.17, 0.40), rotation=(0, math.radians(6), 0), scale=(0.022, 0.03, 0.22), mat=mat_jacket_trim)
    col_r.parent = char_root

    # Connected Arms
    arm_l_pivot = bpy.data.objects.new("ArmLeftPivot", None)
    scene.collection.objects.link(arm_l_pivot)
    arm_l_pivot.location = (-0.28, -0.02, 0.47)
    arm_l_pivot.parent = char_root
    sh_l = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "ShoulderL", location=(0, 0, 0), scale=(0.11, 0.11, 0.11), mat=mat_jacket, subdivisions=2)
    sh_l.parent = arm_l_pivot
    u_arm_l = add_mesh(bpy.ops.mesh.primitive_cylinder_add, "UpperArmL", location=(-0.03, -0.05, -0.15), rotation=(math.radians(14), math.radians(-10), 0), scale=(0.085, 0.085, 0.16), mat=mat_jacket, vertices=10)
    u_arm_l.parent = arm_l_pivot
    f_arm_l = add_mesh(bpy.ops.mesh.primitive_cylinder_add, "ForeArmL", location=(0.01, -0.20, -0.27), rotation=(math.radians(82), math.radians(14), 0), scale=(0.072, 0.072, 0.15), mat=mat_jacket, vertices=10)
    f_arm_l.parent = arm_l_pivot
    hand_l = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "HandL", location=(0.04, -0.35, -0.29), scale=(0.068, 0.085, 0.045), mat=mat_skin, subdivisions=2)
    hand_l.parent = arm_l_pivot

    arm_r_pivot = bpy.data.objects.new("ArmRightPivot", None)
    scene.collection.objects.link(arm_r_pivot)
    arm_r_pivot.location = (0.28, -0.02, 0.47)
    arm_r_pivot.parent = char_root
    sh_r = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "ShoulderR", location=(0, 0, 0), scale=(0.11, 0.11, 0.11), mat=mat_jacket, subdivisions=2)
    sh_r.parent = arm_r_pivot
    u_arm_r = add_mesh(bpy.ops.mesh.primitive_cylinder_add, "UpperArmR", location=(0.03, -0.05, -0.15), rotation=(math.radians(14), math.radians(10), 0), scale=(0.085, 0.085, 0.16), mat=mat_jacket, vertices=10)
    u_arm_r.parent = arm_r_pivot
    f_arm_r = add_mesh(bpy.ops.mesh.primitive_cylinder_add, "ForeArmR", location=(-0.01, -0.20, -0.27), rotation=(math.radians(82), math.radians(-14), 0), scale=(0.072, 0.072, 0.15), mat=mat_jacket, vertices=10)
    f_arm_r.parent = arm_r_pivot
    hand_r = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "HandR", location=(-0.04, -0.35, -0.29), scale=(0.068, 0.085, 0.045), mat=mat_skin, subdivisions=2)
    hand_r.parent = arm_r_pivot

    # Male Head Pivot
    head_pivot = bpy.data.objects.new("HeadPivot", None)
    scene.collection.objects.link(head_pivot)
    head_pivot.location = (0.0, -0.02, 0.67)
    head_pivot.parent = char_root

    head = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "HeadMesh", location=(0, 0, 0.16), scale=(0.255, 0.24, 0.255), mat=mat_skin, subdivisions=3)
    head.parent = head_pivot
    ear_l = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "EarL", location=(-0.25, 0.01, 0.16), scale=(0.042, 0.048, 0.062), mat=mat_skin, subdivisions=2)
    ear_l.parent = head_pivot
    ear_r = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "EarR", location=(0.25, 0.01, 0.16), scale=(0.042, 0.048, 0.062), mat=mat_skin, subdivisions=2)
    ear_r.parent = head_pivot

    nose = add_mesh(bpy.ops.mesh.primitive_cone_add, "Nose", location=(0, -0.242, 0.138), rotation=(math.radians(-10), 0, 0), scale=(0.014, 0.014, 0.020), mat=mat_nose, vertices=3)
    nose.parent = head_pivot

    brow_l = add_mesh(bpy.ops.mesh.primitive_cube_add, "BrowL", location=(-0.092, -0.232, 0.228), rotation=(0, math.radians(-6), 0), scale=(0.042, 0.010, 0.011), mat=mat_hair)
    brow_l.parent = head_pivot
    brow_r = add_mesh(bpy.ops.mesh.primitive_cube_add, "BrowR", location=(0.092, -0.232, 0.228), rotation=(0, math.radians(6), 0), scale=(0.042, 0.010, 0.011), mat=mat_hair)
    brow_r.parent = head_pivot

    eye_l = add_mesh(bpy.ops.mesh.primitive_uv_sphere_add, "EyeL", location=(-0.090, -0.228, 0.172), scale=(0.017, 0.014, 0.028), mat=mat_black, segments=12, ring_count=8)
    eye_l.parent = head_pivot
    glint_l = add_mesh(bpy.ops.mesh.primitive_uv_sphere_add, "GlintL", location=(-0.096, -0.240, 0.182), scale=(0.005, 0.004, 0.006), mat=mat_white, segments=8, ring_count=6)
    glint_l.parent = eye_l

    eye_r = add_mesh(bpy.ops.mesh.primitive_uv_sphere_add, "EyeR", location=(0.090, -0.228, 0.172), scale=(0.017, 0.014, 0.028), mat=mat_black, segments=12, ring_count=8)
    eye_r.parent = head_pivot
    glint_r = add_mesh(bpy.ops.mesh.primitive_uv_sphere_add, "GlintR", location=(0.084, -0.240, 0.182), scale=(0.005, 0.004, 0.006), mat=mat_white, segments=8, ring_count=6)
    glint_r.parent = eye_r

    gl_l = add_mesh(bpy.ops.mesh.primitive_torus_add, "GlassesL", location=(-0.098, -0.252, 0.170), rotation=(math.radians(90), 0, 0), scale=(0.088, 0.088, 0.088), mat=mat_glasses, major_segments=24, minor_segments=8, minor_radius=0.052)
    gl_l.parent = head_pivot
    gl_r = add_mesh(bpy.ops.mesh.primitive_torus_add, "GlassesR", location=(0.098, -0.252, 0.170), rotation=(math.radians(90), 0, 0), scale=(0.088, 0.088, 0.088), mat=mat_glasses, major_segments=24, minor_segments=8, minor_radius=0.052)
    gl_r.parent = head_pivot
    gl_br = add_mesh(bpy.ops.mesh.primitive_cube_add, "GlassesBridge", location=(0.0, -0.252, 0.174), scale=(0.022, 0.005, 0.005), mat=mat_glasses)
    gl_br.parent = head_pivot

    mouth = add_mesh(bpy.ops.mesh.primitive_cube_add, "Mouth", location=(0, -0.236, 0.072), scale=(0.042, 0.010, 0.008), mat=mat_mouth)
    mouth.parent = head_pivot

    # Short Modern Male Hair
    hair_back = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "HairBack", location=(0, 0.04, 0.22), scale=(0.268, 0.255, 0.215), mat=mat_hair, subdivisions=3)
    hair_back.parent = head_pivot
    hair_quiff = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "HairQuiff", location=(0.03, -0.06, 0.37), rotation=(math.radians(-14), math.radians(-16), math.radians(10)), scale=(0.21, 0.16, 0.105), mat=mat_hair, subdivisions=2)
    hair_quiff.parent = head_pivot
    hair_side_top = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "HairSideTop", location=(-0.12, -0.02, 0.34), rotation=(math.radians(-8), math.radians(22), 0), scale=(0.13, 0.14, 0.085), mat=mat_hair, subdivisions=2)
    hair_side_top.parent = head_pivot
    sb_l = add_mesh(bpy.ops.mesh.primitive_cube_add, "SideburnL", location=(-0.215, -0.01, 0.22), rotation=(0, 0, math.radians(-6)), scale=(0.020, 0.040, 0.055), mat=mat_hair)
    sb_l.parent = head_pivot
    sb_r = add_mesh(bpy.ops.mesh.primitive_cube_add, "SideburnR", location=(0.215, -0.01, 0.22), rotation=(0, 0, math.radians(6)), scale=(0.020, 0.040, 0.055), mat=mat_hair)
    sb_r.parent = head_pivot

    # --- Lighting ---
    def add_light(name, ltype, loc, rot, energy, color, size=0.8):
        ldata = bpy.data.lights.new(name=name, type=ltype)
        ldata.energy = energy
        ldata.color = color
        if ltype == "AREA":
            ldata.size = size
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        scene.collection.objects.link(lobj)
        lobj.location = loc
        lobj.rotation_euler = rot
        return lobj

    add_light("WarmKey", "AREA", (-0.82, -1.28, 1.15), (math.radians(64), 0, math.radians(-30)), 82.0, (1.0, 0.68, 0.34), size=0.85)
    add_light("MonitorRim", "AREA", (-1.15, -0.30, 0.72), (math.radians(78), 0, math.radians(-78)), 42.0, (0.22, 0.72, 1.0), size=0.6)
    add_light("BackRim", "AREA", (0.85, 0.95, 1.35), (math.radians(118), 0, math.radians(145)), 48.0, (1.0, 0.78, 0.42), size=0.95)

    def make_cam(name, loc, target_loc, lens=48.0, fstop=2.2):
        cdata = bpy.data.cameras.new(name)
        cdata.lens = lens
        cdata.dof.use_dof = True
        cdata.dof.aperture_fstop = fstop
        cobj = bpy.data.objects.new(name, cdata)
        scene.collection.objects.link(cobj)
        cobj.location = loc
        direction = Vector(target_loc) - Vector(loc)
        cobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        cdata.dof.focus_distance = direction.length
        return cobj

    # Comfortable Medium-Far & Wide Studio Framing (NOT too close up!)
    cam_close = make_cam("Cam_Medium", (0.0, -2.70, 0.80), (0.0, -0.10, 0.56), lens=40.0, fstop=2.4)
    cam_wide = make_cam("Cam_WideStudio", (-0.08, -3.15, 0.82), (-0.08, -0.12, 0.52), lens=38.0, fstop=2.6)

    return {
        "head_pivot": head_pivot,
        "eye_l": eye_l,
        "eye_r": eye_r,
        "mouth": mouth,
        "arm_l": arm_l_pivot,
        "arm_r": arm_r_pivot,
        "cam_close": cam_close,
        "cam_wide": cam_wide,
    }


def render_loop(rigs, cam_obj, frames_dir, out_mp4):
    scene = bpy.context.scene
    fps = 24
    total_frames = 144  # 6.0s seamless talking + gesturing loop!

    scene.render.fps = fps
    scene.frame_start = 1
    scene.frame_end = total_frames
    scene.camera = cam_obj

    head = rigs["head_pivot"]
    eye_l = rigs["eye_l"]
    eye_r = rigs["eye_r"]
    mouth = rigs["mouth"]
    arm_l = rigs["arm_l"]
    arm_r = rigs["arm_r"]

    for f in range(1, total_frames + 1):
        p = (f - 1) / (total_frames - 1)  # 0..1 exact seamless loop
        s1 = math.sin(2.0 * math.pi * p)
        s2 = math.sin(4.0 * math.pi * p)

        # Expressive talking head movement
        head.rotation_euler = (math.radians(4.5 * s2), math.radians(3.0 * s1), math.radians(7.5 * s1))
        head.keyframe_insert(data_path="rotation_euler", frame=f)

        # Natural blink twice per 6s loop
        eye_sz = 0.004 if f in (52, 53, 54, 118, 119, 120) else 0.028
        eye_l.scale = (0.017, 0.014, eye_sz)
        eye_r.scale = (0.017, 0.014, eye_sz)
        eye_l.keyframe_insert(data_path="scale", frame=f)
        eye_r.keyframe_insert(data_path="scale", frame=f)

        # Lively rhythmic speaking mouth
        open_amt = 0.011 + 0.018 * abs(math.sin(2.0 * math.pi * p * 18.0)) * (0.6 + 0.4 * math.sin(2.0 * math.pi * p * 5.0))
        width_amt = 0.036 + 0.010 * math.cos(2.0 * math.pi * p * 14.0)
        mouth.scale = (width_amt, 0.010, open_amt)
        mouth.keyframe_insert(data_path="scale", frame=f)

        # Expressive right hand explaining gesture (lifts smoothly up & forward!)
        g = max(0.0, math.sin(2.0 * math.pi * p * 2.0))
        arm_r.rotation_euler = (math.radians(38 * g), math.radians(-6 * g), math.radians(12 * g))
        arm_r.keyframe_insert(data_path="rotation_euler", frame=f)

        arm_l.rotation_euler = (math.radians(8 + 6 * math.sin(2.0 * math.pi * p * 2.0 + 1.0)), 0, 0)
        arm_l.keyframe_insert(data_path="rotation_euler", frame=f)

    try:
        scene.render.engine = "BLENDER_EEVEE"
    except Exception:
        scene.render.engine = "BLENDER_EEVEE_NEXT"

    if hasattr(scene, "eevee") and hasattr(scene.eevee, "taa_render_samples"):
        scene.eevee.taa_render_samples = 12

    scene.render.resolution_x = 720
    scene.render.resolution_y = 1280
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.render.filepath = os.path.join(frames_dir, "frame_")

    bpy.ops.render.render(animation=True)

    # Encode seamless loop MP4
    subprocess.run(
        [
            "ffmpeg", "-y", "-framerate", str(fps),
            "-i", os.path.join(frames_dir, "frame_%04d.jpg"),
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", out_mp4,
        ],
        check=True, capture_output=True,
    )
    print(f"ENCODED REUSABLE 3D HOST CLIP: {out_mp4}")


if __name__ == "__main__":
    rigs = build_clean_male_studio()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND_DIR, "umkm_studio.blend"))
    # Render 1 clean 6s medium-far studio loop (only 144 frames -> ~3.5 min!)
    render_loop(rigs, rigs["cam_close"], TMP_CLOSE, os.path.join(OUT_3D_DIR, "host_medium.mp4"))
    print("MEDIUM-FAR 3D PROF LOOP DONE!")
