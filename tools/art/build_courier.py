"""Rebuild the original hyperspace courier in a fresh Blender 4.3 session.

Run with --factory-startup and pass a new output directory after --.
"""

import math
import sys
from math import pi
from pathlib import Path

import bpy
from mathutils import Vector


def build(output):
    output = Path(output).resolve()
    if (
        bpy.data.filepath
        or (not bpy.app.background and bpy.data.is_dirty)
        or set(bpy.data.objects.keys()) != {"Camera", "Cube", "Light"}
    ):
        raise RuntimeError("Start a fresh factory scene for the courier.")
    output.mkdir(parents=True, exist_ok=False)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()

    def group(name, parent=None):
        node = bpy.data.objects.new(name, None)
        bpy.context.scene.collection.objects.link(node)
        node.parent = parent
        return node

    ship = group("Courier")
    assembly = group("Hull", ship)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 128
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 960
    scene.render.resolution_y = 460
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"

    def material(name, color, metallic=0.66, roughness=0.34, power=0):
        surface = bpy.data.materials.new(name)
        surface.use_nodes = True
        surface.diffuse_color = (*color, 1)
        b = surface.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*color, 1)
        b.inputs["Metallic"].default_value = metallic
        b.inputs["Roughness"].default_value = roughness
        if power:
            b.inputs["Emission Color"].default_value = (*color, 1)
            b.inputs["Emission Strength"].default_value = power
        return surface

    metal = material("Brushed alloy", (0.45, 0.5, 0.6))
    ceramic = material("Pale armour", (0.78, 0.82, 0.9), 0.39)
    steel = material("Titanium", (0.11, 0.14, 0.19))
    navy = material("Fuselage", (0.022, 0.036, 0.07))
    dark = material("Carbon", (0.005, 0.009, 0.02))
    paint = material("Insignia", (0.78, 0.085, 0.019), 0.23)
    amber = material("Beacons", (1, 0.095, 0.008), 0.02, 0.35, 5)
    canopy = material("Canopy", (0.014, 0.08, 0.14), 0.84, 0.13)
    blue = material("Nozzle", (0.004, 0.16, 1), 0.02, 0.3, 6)
    cyan = material("Ion chamber", (0.05, 0.73, 1), 0.02, 0.3, 9)
    white = material("Core", (0.6, 0.95, 1), 0.02, 0.3, 30)

    def finish_part(part, surface, b=0.02):
        part.parent = assembly
        part.name = surface.name
        part.data.materials.append(surface)
        if b:
            modifier = part.modifiers.new("Edge", "BEVEL")
            modifier.width = b
            modifier.segments = 2
            part.modifiers.new("Face", "WEIGHTED_NORMAL")
        return part

    def box(x, y, z, w, d, h, surface, b=0.025):
        bpy.ops.mesh.primitive_cube_add(location=(x, y, z))
        part = bpy.context.object
        part.dimensions = (w, d, h)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        return finish_part(part, surface, b)

    def cylinder(x, y, z, r, d, surface, r2=None, segments=36):
        bpy.ops.mesh.primitive_cone_add(
            vertices=segments,
            radius1=r if r2 is None else r2,
            radius2=r,
            depth=d,
            location=(x, y, z),
            rotation=(pi / 2, 0, 0),
        )
        return finish_part(bpy.context.object, surface, 0.011)

    def panel(vertices, surface, thick=0.08):
        mesh = bpy.data.meshes.new("Plate")
        mesh.from_pydata(vertices, [], [list(range(len(vertices)))])
        mesh.update()
        part = bpy.data.objects.new("Plate", mesh)
        scene.collection.objects.link(part)
        modifier = part.modifiers.new("Shell", "SOLIDIFY")
        modifier.thickness = thick
        modifier.offset = 0
        return finish_part(part, surface, 0.017)

    def light(pos, power, color, size):
        light_data = bpy.data.lights.new("Light", "AREA")
        light_data.energy = power
        light_data.shape = "DISK"
        light_data.size = size
        light_data.color = color
        part = bpy.data.objects.new("Light", light_data)
        scene.collection.objects.link(part)
        part.location = pos
        part.rotation_euler = (-Vector(pos)).to_track_quat("-Z", "Y").to_euler()

    light((1, 5, 3), 3800, (0.21, 0.52, 1), 5)
    light((-5, -3, 7), 1320, (0.54, 0.79, 1), 6)
    light((0, -6, 1), 530, (0.07, 0.27, 1), 3)
    light((6, 2, -3), 1750, (0.12, 0.4, 1), 3)
    cylinder(0, 0.28, 0, 0.84, 4.4, navy, 0.37, 10)
    cylinder(0, -1.1, 0.02, 0.79, 1.47, steel, 0.85, 10)
    box(0, 0.3, 0.44, 1.07, 3.45, 0.39, metal, 0.19)
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=24, ring_count=12, location=(0, 0.78, 0.64)
    )
    part = bpy.context.object
    part.scale = (0.47, 1.32, 0.43)
    finish_part(part, canopy, 0)
    for i in range(7):
        box(0, -0.65 - i * 0.18, 0.749, 0.83, 0.118, 0.09, navy if i % 2 else steel)
    for i in range(7):
        box(
            0,
            -1.91,
            0.03 + (i - 3) * 0.101,
            0.86,
            0.14,
            0.065,
            metal if i % 2 else dark,
        )
    box(0, -2, 0.045, 0.53, 0.06, 0.05, amber)
    for sign in (-1, 1):
        side = "Port" if sign < 0 else "Starboard"
        assembly = wing_group = group(side + " wing", ship)

        def plate(points, surface, t=0.07, sign=sign):
            return panel([(x * sign, y, z) for x, y, z in points[::sign]], surface, t)

        def wing(points, surface, z=0, t=0.07):
            plate([(x, y, 0.05 - 0.085 * x + z) for x, y in points], surface, t)

        wing(
            [
                (0.4, 1.99),
                (2.02, 1.05),
                (4.81, -1.82),
                (4.91, -2.51),
                (2.21, -1.78),
                (0.47, -1.58),
            ],
            steel,
            0,
            0.25,
        )
        wing(
            [
                (1.5, 1.2),
                (2, 0.98),
                (4.79, -1.85),
                (4.76, -2.04),
                (2.57, -1.24),
                (1.5, -0.22),
            ],
            ceramic,
            0.14,
        )
        wing(
            [(1.55, -0.32), (2.51, -1.29), (4.5, -2.05), (4.58, -2.31), (1.66, -1.55)],
            metal,
            0.14,
        )
        wing([(3.49, -0.49), (3.81, -0.82), (4.15, -2.24), (3.79, -2.13)], paint, 0.195)
        wing([(3.27, -0.28), (3.38, -0.39), (3.66, -2.1), (3.53, -2.05)], paint, 0.197)
        plate(
            [
                (4.54, -1.92, -0.42),
                (4.86, -2.46, -0.45),
                (5.17, -2.78, 0.5),
                (5, -2.21, 0.35),
            ],
            metal,
            0.11,
        )
        plate(
            [
                (0.99, -0.6, 0.34),
                (1.28, -2.14, 0.25),
                (1.77, -2.36, 1.74),
                (1.71, -1.91, 1.58),
            ],
            steel,
            0.14,
        )
        plate(
            [
                (1.52, -1.66, 1.05),
                (1.65, -2.31, 1.21),
                (1.73, -2.37, 1.53),
                (1.62, -1.8, 1.39),
            ],
            paint,
            0.15,
        )
        box(sign * 4.82, -2.48, -0.29, 0.11, 0.09, 0.079, amber)
        for x, z, r, y in [(1.18, 0.016, 0.556, -1.98), (2.78, -0.19, 0.244, -2.02)]:
            assembly = group(
                side + (" main engine" if x < 2 else " auxiliary engine"), wing_group
            )
            x *= sign
            cylinder(x, y + 1.61, z, r, 3.25, metal, r * 0.66, 16)
            cylinder(x, y + 0.85, z, r * 1.03, 0.74, navy, r * 0.98, 16)
            for offset in [0.19, 0.42, 0.89, 1.1, 1.95, 2.12]:
                cylinder(x, y + offset, z, r * (1.06 - offset * 0.085), 0.06, steel)
            for distance, radius_scale, surface in [
                (0, 1.055, steel),
                (0.08, 0.956, metal),
                (0.16, 0.867, dark),
                (0.205, 0.76, blue),
                (0.23, 0.64, cyan),
                (0.24, 0.51, white),
            ]:
                cylinder(x, y - distance, z, radius_scale * r, 0.084, surface)
            for j in range(16):
                a = j * pi / 8
                box(
                    x + math.sin(a) * r * 0.926,
                    y - 0.14,
                    z + math.cos(a) * r * 0.926,
                    r * 0.22,
                    0.166,
                    r * 0.088,
                    navy,
                    0.005,
                ).rotation_euler.y = a
        assembly = wing_group
        box(sign * 0.654, -1.11, 0.531, 0.17, 1.67, 0.13, paint)
        box(sign * 0.654, -1.92, 0.539, 0.175, 0.066, 0.098, amber)
        for i in range(3):
            box(
                sign * (1.87 + 0.17 * i),
                -1.24,
                -0.01,
                0.105,
                0.84 - i * 0.13,
                0.112,
                navy,
            )
        cylinder(0.24 * sign, -1.94, -0.42, 0.142, 0.27, dark)
        cylinder(0.24 * sign, -2.09, -0.42, 0.093, 0.05, cyan)
    bpy.ops.object.camera_add(location=(0.18, -16, 5.05))
    camera = bpy.context.object
    camera.rotation_euler = (
        (Vector((0, -0.48, 0.22)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    camera.data.lens = 48
    scene.camera = camera

    scene.name = "Courier studio"
    scene.render.filepath = "//courier.png"
    bpy.ops.object.select_all(action="DESELECT")
    ship.select_set(True)
    bpy.context.view_layer.objects.active = ship
    for obj in ship.children_recursive:
        obj.select_set(True)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(
        filepath=str(output / "Courier.glb"),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_animations=False,
    )
    bpy.ops.object.select_all(action="DESELECT")
    ship.select_set(True)
    for area in bpy.context.screen.areas if bpy.context.screen else []:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
            area.spaces.active.shading.color_type = "MATERIAL"
            area.spaces.active.overlay.show_overlays = False
    bpy.ops.wm.save_as_mainfile(
        filepath=str(output / "Courier.blend"), relative_remap=False
    )


if __name__ == "__main__":
    build(sys.argv[sys.argv.index("--") + 1])
