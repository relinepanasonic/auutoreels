"""
Closed-loop 3D Low-Poly Male Creator Studio Builder & Animator for Blender 5.3+
- Stylish young Indonesian male low-poly character ("Raka"): short swept modern hair, ears, eyebrows,
  round glasses, vibrant emerald-teal jacket, connected shoulder->arm->hand rig with natural gestures
- Vibrant AgX - High Contrast color grading (rich saturated colors, never washed-out pastel!)
- Cute vibrant coral-orange low-poly UMKM desk mascot ("Piko")
- Cozy night studio desk with glowing monitor, mug, sticky notes & vibrant amber/cyan bokeh city lights

Run stills check (10s):
  blender --background --python scripts/render_3d_preview.py -- --stills-only
Run full 8.4s seamless looping preview:
  blender --background --python scripts/render_3d_preview.py
"""

import json
import math
import os
import sys
import bpy
from mathutils import Vector

WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST_PATH = os.path.join(WORKSPACE, "src", "episodes", "ep01", "manifest.json")
BLEND_DIR = os.path.join(WORKSPACE, "blender")
OUT_FRAMES_DIR = os.path.join(WORKSPACE, "output", "ep01-kaskus", "_tmp", "3d_frames")
os.makedirs(BLEND_DIR, exist_ok=True)
os.makedirs(OUT_FRAMES_DIR, exist_ok=True)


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


def build_studio_and_characters():
    clear_scene()
    scene = bpy.context.scene

    # --- Vibrant Cinematic Color Management (Kills washed-out pastel look!) ---
    scene.view_settings.view_transform = "AgX"
    for look_name in ("AgX - Punchy", "AgX - High Contrast", "AgX - Medium High Contrast"):
        try:
            scene.view_settings.look = look_name
            break
        except Exception:
            pass
    scene.view_settings.exposure = 0.15

    # --- Rich, Vibrant Materials (Brand-aligned Emerald, Gold, Coral-Orange) ---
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
    mat_monitor_body = make_mat("MonitorBody", (0.05, 0.06, 0.08), roughness=0.45)
    mat_monitor_glow = make_mat("MonitorGlow", (0.06, 0.18, 0.38), roughness=0.2, emission=(0.14, 0.48, 1.0), emission_strength=2.8)
    mat_code_cyan = make_mat("CodeCyan", (0.20, 0.90, 1.0), emission=(0.20, 0.90, 1.0), emission_strength=4.0)
    mat_code_gold = make_mat("CodeGold", (1.0, 0.78, 0.15), emission=(1.0, 0.78, 0.15), emission_strength=4.2)
    mat_mascot = make_mat("MascotVibrantOrange", (0.96, 0.26, 0.06), roughness=0.52)
    mat_window_frame = make_mat("WindowFrame", (0.03, 0.04, 0.06), roughness=0.8)
    mat_wall = make_mat("DarkWall", (0.015, 0.028, 0.055), roughness=0.9)

    # --- Deep Rich Night Studio World ---
    world = bpy.data.worlds.new("NightStudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.012, 0.025, 0.055, 1.0)
    bg.inputs["Strength"].default_value = 0.20

    # --- Cozy Night Desk & Props ---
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

    # Keyboard, Mug, Sticky Notes
    add_mesh(bpy.ops.mesh.primitive_cube_add, "Keyboard", location=(-0.12, -0.44, 0.068), rotation=(0, 0, math.radians(4)), scale=(0.34, 0.11, 0.018), mat=mat_monitor_body)
    mug = add_mesh(bpy.ops.mesh.primitive_cylinder_add, "CoffeeMug", location=(-0.26, -0.60, 0.145), scale=(0.080, 0.080, 0.095), mat=mat_mug, vertices=10)
    mug_h = add_mesh(bpy.ops.mesh.primitive_torus_add, "MugHandle", location=(-0.17, -0.60, 0.145), rotation=(math.radians(90), 0, 0), scale=(0.046, 0.046, 0.046), mat=mat_mug, major_segments=10, minor_segments=6)
    mug_h.parent = mug
    add_mesh(bpy.ops.mesh.primitive_cube_add, "Sticky1", location=(0.06, -0.62, 0.054), rotation=(0, 0, math.radians(8)), scale=(0.08, 0.08, 0.004), mat=mat_note)
    add_mesh(bpy.ops.mesh.primitive_cube_add, "Sticky2", location=(0.28, -0.64, 0.054), rotation=(0, 0, math.radians(-12)), scale=(0.085, 0.085, 0.004), mat=mat_note)

    # --- Background Window Frame + Vibrant Amber & Cyan Bokeh City Lights ---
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

    # Broad Male Torso & Vibrant Emerald-Teal Varsity/Bomber Jacket
    torso = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "InnerTorso", location=(0, 0, 0.34), scale=(0.26, 0.19, 0.33), mat=mat_shirt, subdivisions=2)
    torso.parent = char_root
    j_left = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "JacketLeft", location=(-0.19, -0.02, 0.35), scale=(0.17, 0.19, 0.33), mat=mat_jacket, subdivisions=2)
    j_left.parent = char_root
    j_right = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "JacketRight", location=(0.19, -0.02, 0.35), scale=(0.17, 0.19, 0.33), mat=mat_jacket, subdivisions=2)
    j_right.parent = char_root
    # Clean sleek gold-trimmed collar stripes
    col_l = add_mesh(bpy.ops.mesh.primitive_cube_add, "CollarL", location=(-0.085, -0.17, 0.40), rotation=(0, math.radians(-6), 0), scale=(0.022, 0.03, 0.22), mat=mat_jacket_trim)
    col_l.parent = char_root
    col_r = add_mesh(bpy.ops.mesh.primitive_cube_add, "CollarR", location=(0.085, -0.17, 0.40), rotation=(0, math.radians(6), 0), scale=(0.022, 0.03, 0.22), mat=mat_jacket_trim)
    col_r.parent = char_root

    # --- PROPERLY CONNECTED 3D SHOULDER -> ARM -> FOREARM -> HAND ---
    # Left Arm (connected shoulder ball + angled sleeve resting naturally forward toward desk)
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

    # Right Arm (connected shoulder ball + forearm + hand that lifts UP & FORWARD cleanly when explaining!)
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

    # --- MALE HEAD PIVOT ---
    head_pivot = bpy.data.objects.new("HeadPivot", None)
    scene.collection.objects.link(head_pivot)
    head_pivot.location = (0.0, -0.02, 0.67)
    head_pivot.parent = char_root

    # Clean Low-Poly Head + Ears
    head = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "HeadMesh", location=(0, 0, 0.16), scale=(0.255, 0.24, 0.255), mat=mat_skin, subdivisions=3)
    head.parent = head_pivot
    ear_l = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "EarL", location=(-0.25, 0.01, 0.16), scale=(0.042, 0.048, 0.062), mat=mat_skin, subdivisions=2)
    ear_l.parent = head_pivot
    ear_r = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "EarR", location=(0.25, 0.01, 0.16), scale=(0.042, 0.048, 0.062), mat=mat_skin, subdivisions=2)
    ear_r.parent = head_pivot

    # Nose
    nose = add_mesh(bpy.ops.mesh.primitive_cone_add, "Nose", location=(0, -0.242, 0.138), rotation=(math.radians(-10), 0, 0), scale=(0.014, 0.014, 0.020), mat=mat_nose, vertices=3)
    nose.parent = head_pivot

    # Crisp Masculine Eyebrows
    brow_l = add_mesh(bpy.ops.mesh.primitive_cube_add, "BrowL", location=(-0.092, -0.232, 0.228), rotation=(0, math.radians(-6), 0), scale=(0.042, 0.010, 0.011), mat=mat_hair)
    brow_l.parent = head_pivot
    brow_r = add_mesh(bpy.ops.mesh.primitive_cube_add, "BrowR", location=(0.092, -0.232, 0.228), rotation=(0, math.radians(6), 0), scale=(0.042, 0.010, 0.011), mat=mat_hair)
    brow_r.parent = head_pivot

    # Eyes + White Glint
    eye_l = add_mesh(bpy.ops.mesh.primitive_uv_sphere_add, "EyeL", location=(-0.090, -0.228, 0.172), scale=(0.017, 0.014, 0.028), mat=mat_black, segments=12, ring_count=8)
    eye_l.parent = head_pivot
    glint_l = add_mesh(bpy.ops.mesh.primitive_uv_sphere_add, "GlintL", location=(-0.096, -0.240, 0.182), scale=(0.005, 0.004, 0.006), mat=mat_white, segments=8, ring_count=6)
    glint_l.parent = eye_l

    eye_r = add_mesh(bpy.ops.mesh.primitive_uv_sphere_add, "EyeR", location=(0.090, -0.228, 0.172), scale=(0.017, 0.014, 0.028), mat=mat_black, segments=12, ring_count=8)
    eye_r.parent = head_pivot
    glint_r = add_mesh(bpy.ops.mesh.primitive_uv_sphere_add, "GlintR", location=(0.084, -0.240, 0.182), scale=(0.005, 0.004, 0.006), mat=mat_white, segments=8, ring_count=6)
    glint_r.parent = eye_r

    # Stylish Thin Gold-Rim Round Glasses
    gl_l = add_mesh(bpy.ops.mesh.primitive_torus_add, "GlassesL", location=(-0.098, -0.252, 0.170), rotation=(math.radians(90), 0, 0), scale=(0.088, 0.088, 0.088), mat=mat_glasses, major_segments=24, minor_segments=8, minor_radius=0.052)
    gl_l.parent = head_pivot
    gl_r = add_mesh(bpy.ops.mesh.primitive_torus_add, "GlassesR", location=(0.098, -0.252, 0.170), rotation=(math.radians(90), 0, 0), scale=(0.088, 0.088, 0.088), mat=mat_glasses, major_segments=24, minor_segments=8, minor_radius=0.052)
    gl_r.parent = head_pivot
    gl_br = add_mesh(bpy.ops.mesh.primitive_cube_add, "GlassesBridge", location=(0.0, -0.252, 0.174), scale=(0.022, 0.005, 0.005), mat=mat_glasses)
    gl_br.parent = head_pivot

    # Lip-Sync Mouth
    mouth = add_mesh(bpy.ops.mesh.primitive_cube_add, "Mouth", location=(0, -0.236, 0.072), scale=(0.042, 0.010, 0.008), mat=mat_mouth)
    mouth.parent = head_pivot

    # --- SHORT MODERN MALE HAIRSTYLE (Clean Tapered Fade + Side-Swept Quiff, NO long bob!) ---
    hair_back = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "HairBack", location=(0, 0.04, 0.22), scale=(0.268, 0.255, 0.215), mat=mat_hair, subdivisions=3)
    hair_back.parent = head_pivot
    # Swept-up stylish front quiff (asymmetric male side-part!)
    hair_quiff = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "HairQuiff", location=(0.03, -0.06, 0.37), rotation=(math.radians(-14), math.radians(-16), math.radians(10)), scale=(0.21, 0.16, 0.105), mat=mat_hair, subdivisions=2)
    hair_quiff.parent = head_pivot
    hair_side_top = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "HairSideTop", location=(-0.12, -0.02, 0.34), rotation=(math.radians(-8), math.radians(22), 0), scale=(0.13, 0.14, 0.085), mat=mat_hair, subdivisions=2)
    hair_side_top.parent = head_pivot
    # Clean tucked sideburns above ears
    sb_l = add_mesh(bpy.ops.mesh.primitive_cube_add, "SideburnL", location=(-0.215, -0.01, 0.22), rotation=(0, 0, math.radians(-6)), scale=(0.020, 0.040, 0.055), mat=mat_hair)
    sb_l.parent = head_pivot
    sb_r = add_mesh(bpy.ops.mesh.primitive_cube_add, "SideburnR", location=(0.215, -0.01, 0.22), rotation=(0, 0, math.radians(6)), scale=(0.020, 0.040, 0.055), mat=mat_hair)
    sb_r.parent = head_pivot

    # --- CUTE VIBRANT CORAL-ORANGE LOW-POLY DESK MASCOT ("PIKO") ---
    mascot_root = bpy.data.objects.new("MascotRoot", None)
    scene.collection.objects.link(mascot_root)
    mascot_root.location = (0.34, -0.52, 0.14)
    mascot_root.rotation_euler = (0, 0, math.radians(-14))

    m_body = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "MascotBody", location=(0, 0, 0.05), scale=(0.135, 0.115, 0.115), mat=mat_mascot, subdivisions=1)
    m_body.parent = mascot_root
    for ear_x in (-0.11, 0.11):
        ear = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, f"MascotNub_{ear_x}", location=(ear_x, 0, 0.06), scale=(0.055, 0.055, 0.055), mat=mat_mascot, subdivisions=1)
        ear.parent = mascot_root
    m_top = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, "MascotTop", location=(0, 0, 0.155), scale=(0.065, 0.055, 0.045), mat=mat_mascot, subdivisions=1)
    m_top.parent = mascot_root
    for ft_x in (-0.055, 0.055):
        ft = add_mesh(bpy.ops.mesh.primitive_ico_sphere_add, f"MascotFoot_{ft_x}", location=(ft_x, -0.02, -0.065), scale=(0.042, 0.05, 0.028), mat=mat_mascot, subdivisions=1)
        ft.parent = mascot_root
    for me_x in (-0.045, 0.045):
        me = add_mesh(bpy.ops.mesh.primitive_cube_add, f"MascotEye_{me_x}", location=(me_x, -0.105, 0.06), scale=(0.013, 0.008, 0.036), mat=mat_black)
        me.parent = mascot_root

    # --- VIBRANT CINEMATIC LIGHTING (Warm Golden Key + Electric Cyan Monitor Rim) ---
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
    add_light("MascotFill", "POINT", (0.55, -1.05, 0.55), (0, 0, 0), 22.0, (1.0, 0.80, 0.52))

    # --- 3 CINEMATIC CAMERAS WITH CRISP FOCUS + BOKEH ---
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

    cam_close = make_cam("Cam_CloseUp", (0.04, -1.68, 0.82), (0.04, -0.06, 0.74), lens=48.0, fstop=2.2)
    cam_wide = make_cam("Cam_WideDesk", (-0.05, -2.20, 0.76), (-0.06, -0.14, 0.54), lens=44.0, fstop=2.4)
    cam_mascot = make_cam("Cam_Mascot", (0.44, -1.20, 0.24), (0.34, -0.58, 0.19), lens=62.0, fstop=1.8)

    return {
        "char_root": char_root,
        "head_pivot": head_pivot,
        "eye_l": eye_l,
        "eye_r": eye_r,
        "mouth": mouth,
        "arm_l": arm_l_pivot,
        "arm_r": arm_r_pivot,
        "mascot_root": mascot_root,
        "cam_close": cam_close,
        "cam_wide": cam_wide,
        "cam_mascot": cam_mascot,
    }


def animate_and_render(rigs, stills_only=False):
    scene = bpy.context.scene
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    fps = 24
    dur_sec = 8.40
    total_frames = int(round(dur_sec * fps))

    scene.render.fps = fps
    scene.frame_start = 1
    scene.frame_end = total_frames

    words = []
    for chunk in manifest["captionChunks"]:
        for w in chunk["words"]:
            if w["start"] < dur_sec:
                words.append(w)

    head = rigs["head_pivot"]
    eye_l = rigs["eye_l"]
    eye_r = rigs["eye_r"]
    mouth = rigs["mouth"]
    arm_l = rigs["arm_l"]
    arm_r = rigs["arm_r"]
    mascot = rigs["mascot_root"]

    for f in range(1, total_frames + 1):
        t = (f - 1) / fps
        loop_phase = (f - 1) / (total_frames - 1)
        loop_sin = math.sin(2.0 * math.pi * loop_phase)
        loop_cos = math.cos(2.0 * math.pi * loop_phase)

        # Organic male head turns & nods (seamless loop)
        head_yaw = math.radians(7.0 * math.sin(2.0 * math.pi * loop_phase * 2.0) + 3.0 * loop_sin)
        head_pitch = math.radians(4.0 * math.sin(2.0 * math.pi * loop_phase * 3.0))
        head_roll = math.radians(3.0 * loop_sin)
        head.rotation_euler = (head_pitch, head_roll, head_yaw)
        head.keyframe_insert(data_path="rotation_euler", frame=f)

        # Natural blinking
        blink_phase = f % 76
        eye_sz = 0.004 if blink_phase in (72, 73, 74) else 0.028
        eye_l.scale = (0.017, 0.014, eye_sz)
        eye_r.scale = (0.017, 0.014, eye_sz)
        eye_l.keyframe_insert(data_path="scale", frame=f)
        eye_r.keyframe_insert(data_path="scale", frame=f)

        # Word-synced lip-sync
        speaking = any(w["start"] <= t <= w["end"] + 0.03 for w in words)
        if speaking:
            open_amt = 0.012 + 0.018 * abs(math.sin(t * 22.0))
            width_amt = 0.038 + 0.010 * math.cos(t * 16.0)
        else:
            open_amt = 0.008
            width_amt = 0.042
        mouth.scale = (width_amt, 0.010, open_amt)
        mouth.keyframe_insert(data_path="scale", frame=f)

        # Connected Right Arm lifts UP & FORWARD (+X rotation raises arm in front of chest/face!)
        if 1.0 <= t <= 2.4:
            g = math.sin(math.pi * (t - 1.0) / 1.4)
            arm_r.rotation_euler = (math.radians(42 * g), math.radians(-8 * g), math.radians(14 * g))
        elif 6.7 <= t <= 8.0:
            g = math.sin(math.pi * (t - 6.7) / 1.3)
            arm_r.rotation_euler = (math.radians(46 * g), math.radians(-6 * g), math.radians(12 * g))
        else:
            arm_r.rotation_euler = (math.radians(4 * math.sin(t * 5.0)), 0, 0)
        arm_r.keyframe_insert(data_path="rotation_euler", frame=f)

        # Subtle natural left arm gesture
        arm_l.rotation_euler = (math.radians(6 + 4 * math.cos(t * 4.5)), 0, 0)
        arm_l.keyframe_insert(data_path="rotation_euler", frame=f)

        # Cute mascot bounce
        bounce = abs(math.sin(2.0 * math.pi * loop_phase * 5.0)) * 0.022
        mascot.location = (0.34, -0.52, 0.14 + bounce)
        mascot.rotation_euler = (0, math.radians(6.0 * math.sin(2.0 * math.pi * loop_phase * 4.0)), math.radians(-14 + 5 * loop_cos))
        mascot.keyframe_insert(data_path="location", frame=f)
        mascot.keyframe_insert(data_path="rotation_euler", frame=f)

    cuts = [
        (1, rigs["cam_close"]),
        (int(2.4 * fps), rigs["cam_wide"]),
        (int(4.9 * fps), rigs["cam_mascot"]),
        (int(6.6 * fps), rigs["cam_close"]),
    ]
    scene.camera = rigs["cam_close"]
    for cf, cam_obj in cuts:
        m = scene.timeline_markers.new(f"Cut_{cf}", frame=cf)
        m.camera = cam_obj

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

    blend_path = os.path.join(BLEND_DIR, "umkm_studio.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    if stills_only:
        for label, fnum, cam in [
            ("still_closeup", 42, rigs["cam_close"]),
            ("still_widedesk", 70, rigs["cam_wide"]),
            ("still_mascot", 130, rigs["cam_mascot"]),
        ]:
            scene.camera = cam
            scene.frame_set(fnum)
            scene.render.filepath = os.path.join(OUT_FRAMES_DIR, f"{label}.jpg")
            bpy.ops.render.render(write_still=True)
        print("DONE rendering 3 verification stills!")
        return

    scene.render.filepath = os.path.join(OUT_FRAMES_DIR, "frame_")
    bpy.ops.render.render(animation=True)
    print("DONE rendering 3D frames!")


if __name__ == "__main__":
    stills = "--stills-only" in sys.argv
    rigs = build_studio_and_characters()
    animate_and_render(rigs, stills_only=stills)
