"""Build the lab only. Blender 4.3, MPFB extension enabled, CC0 system asset pack.
blender -b --python-exit-code 1 -P tools/art/build_mpfb_lab.py -- /path/to/extracted/pack
"""

import addon_utils
import bpy
import math
import numpy as np
from pathlib import Path
import sys
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_showcase as rig
from build_showcase import mat, make, rounded, tube, ellipsoid, loft, weights_z

if not any(m.endswith(".mpfb.services.humanservice") for m in sys.modules):
    addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
HumanService = next(
    m.HumanService for k, m in sys.modules.items() if k.endswith(".mpfb.services.humanservice")
)
TargetService = next(
    m.TargetService for k, m in sys.modules.items() if k.endswith(".mpfb.services.targetservice")
)
PACK = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
OUTPUT = rig.ROOT / "assets/models"
CAST = {
    "anakin": dict(
        age=0.425,
        muscle=0.69,
        weight=0.47,
        width=1.00,
        skin="young_caucasian_male",
        hair="short03",
        iris="bluegreen",
        cloth="#47362e",
        trim="#211a18",
        under="#786555",
        boot="#30231e",
        hand="#bd8768",
    ),
    "obiwan": dict(
        age=0.59,
        muscle=0.63,
        weight=0.51,
        width=0.975,
        skin="middleage_caucasian_male",
        hair="short02",
        iris="blue",
        cloth="#d9c49c",
        trim="#e6d7b8",
        under="#786248",
        boot="#593a27",
        hand="#c49573",
    ),
    "mace": dict(
        age=0.68,
        muscle=0.83,
        weight=0.59,
        width=1.055,
        skin="middleage_african_male",
        hair=None,
        iris="brown",
        cloth="#bb9466",
        trim="#725034",
        under="#493323",
        boot="#37231e",
        hand="#724830",
    ),
}


def textured(name, path, size, rough, alpha=False, patch=None):
    """Keep only the surface patches sampled by the exported head."""
    surface = mat(name, "#ffffff", rough)
    image = bpy.data.images.load(str(path))
    image.scale(size, size)
    if patch:
        pixels = np.empty(size * size * 4, dtype=np.float32)
        image.pixels.foreach_get(pixels)
        used = np.zeros((size, size), dtype=bool)
        for face in patch.data.polygons:
            uv = [patch.data.uv_layers.active.data[i].uv for i in face.loop_indices]
            x, y = zip(*uv)
            used[
                max(0, int(min(y) * size) - 6) : int(max(y) * size) + 7,
                max(0, int(min(x) * size) - 6) : int(max(x) * size) + 7,
            ] = True
        pixels.reshape(size, size, 4)[~used] = [0.32, 0.23, 0.19, 1.0]
        image.pixels.foreach_set(pixels)
    image.file_format = "PNG"
    image.pack()
    nodes = surface.node_tree
    shader = nodes.nodes.get("Principled BSDF")
    texture = nodes.nodes.new("ShaderNodeTexImage")
    texture.image = image
    nodes.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    if alpha:
        nodes.links.new(texture.outputs["Alpha"], shader.inputs["Alpha"])
        surface.surface_render_method = "DITHERED"
    return surface


def portrait(hero, p):
    params = TargetService.get_default_macro_info_dict()
    params.update(age=p["age"], muscle=p["muscle"], gender=1.0, weight=p["weight"])
    african = 0.96 if hero == "mace" else 0.025
    params["race"].update(african=african, caucasian=0.975 - african, asian=0.025)
    human = HumanService.create_human(macro_detail_dict=params)
    human.modifiers.clear()
    parts = [
        ("eyes", "high-poly", "Eyes", PACK / "eyes/materials" / (p["iris"] + "_eye.png"), 512, 0.24),
        (
            "eyebrows",
            "eyebrow003",
            "Eyebrows",
            PACK / "eyebrows/eyebrow003/eyebrow003.png",
            256,
            0.86,
        ),
    ]
    if p["hair"]:
        h = p["hair"]
        parts.append(("hair", h, "Hair", PACK / "hair" / h / (h + "_diffuse.png"), 1024, 0.58))
    attachments = [
        HumanService.add_mhclo_asset(
            str(PACK / folder / key / (key + ".mhclo")),
            human,
            asset_type=kind,
            subdiv_levels=0,
            set_up_rigging=False,
        )
        for folder, key, kind, *_ in parts
    ]
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    mesh = human.evaluated_get(graph).data

    def group(name):
        idx = human.vertex_groups[name].index
        return [v.index for v in human.data.vertices if any(g.group == idx for g in v.groups)]

    def center(name):
        ids = group(name)
        return sum((mesh.vertices[i].co for i in ids), Vector()) / len(ids)

    top = max(mesh.vertices[i].co.z for i in group("body"))
    neck = center("joint-neck")
    eye = center("joint-l-eye")
    factor = 0.153 / (top - eye.z)
    mid = center("joint-head").y

    def transform(co):
        return (-co.x * factor * p["width"], (mid - co.y) * factor, 2.012 + (co.z - top) * factor)

    def copy(source, indices, name, surface):
        faces = [f for f in source.polygons if all(i in indices for i in f.vertices)]
        ids = sorted({v for f in faces for v in f.vertices})
        remap = {v: i for i, v in enumerate(ids)}
        obj = make(
            name,
            [transform(source.vertices[i].co) for i in ids],
            [[remap[i] for i in f.vertices] for f in faces],
            surface,
            lambda v: weights_z(v[2], "Head", "Spine", 1.612, 0.051),
        )
        layer = obj.data.uv_layers.new()
        uv = source.uv_layers.active.data
        for dest, face in zip(obj.data.polygons, faces):
            for i, j in zip(dest.loop_indices, face.loop_indices):
                layer.data[i].uv = uv[j].uv
        return obj

    head = copy(
        mesh,
        {i for i in group("body") if mesh.vertices[i].co.z > neck.z - 0.036},
        "MPFB portrait",
        mat("Base", "#966044"),
    )
    # Taper the cropped shoulders inside the collar, leaving the neck above intact.
    for vertex in head.data.vertices:
        co = vertex.co
        t = max(0, min(1, (1.715 - co.z) / 0.075))
        if t > 0:
            co.x *= 1 - 0.47 * t
            co.y = co.y * (1 - 0.32 * t) + 0.014 * t
    head.data.update()
    head.data.materials[0] = textured(
        "Complexion", next((PACK / "skins" / p["skin"]).glob("*.png")), 1536, 0.62, patch=head
    )
    for obj, (_, key, kind, image, res, rough) in zip(attachments, parts):
        source = obj.evaluated_get(graph).data
        part = copy(
            source, range(len(source.vertices)), kind, textured(kind, image, res, rough, True)
        )
        if kind == "Hair":
            for vertex in part.data.vertices:
                co = vertex.co
                if hero == "anakin":
                    co.z += (
                        0.075
                        * max(0, min(1, (co.y - 0.022) / 0.079))
                        * max(0, min(1, (2.09 - co.z) / 0.17))
                    )
                    co.z -= (
                        0.135
                        * max(0, min(1, (-0.005 - co.y) / 0.095))
                        * max(0, min(1, (2.02 - co.z) / 0.14))
                    )
                    co.x *= 1.14
                    co.y *= 1.045
                else:
                    co.z -= 0.006 * max(0, min(1, (co.z - 1.944) / 0.11))
            part.data.update()
    # Close the scalp below transparent hair cards, especially at the crown
    # seen from the over-the-shoulder game camera.
    if p["hair"]:
        shade = mat("Hair roots", "#462c20" if hero == "anakin" else "#583623", 0.83)
        head.data.materials.append(shade)
        for face in head.data.polygons:
            x, y, z = face.center
            if z > 1.955 or (y < -0.006 and z > 1.895) or (y < -0.063 and z > 1.812):
                face.material_index = 1

    # Project facial details onto the actual fitted face.
    def at(x, z, offset=0.001):
        hit, loc, _, _ = head.ray_cast(Vector((x, 0.4, z)), Vector((0, -1, 0)))
        return x, (loc.y + offset if hit else 0.108), z

    if hero == "obiwan":
        beard = mat("Beard", "#663b26", 0.92)

        def whisker(c):
            x, y, z = abs(c.x), c.y, c.z
            edge = 1.726 + min(0.10, x) * 0.24 + 0.055 * (x / 0.118) ** 4
            return (
                y > 0.007
                and z > 1.689
                and (
                    z < edge + 0.01
                    or (0.034 < x < 0.066 and z < 1.763 - 0.75 * abs(x - 0.03))
                    or (x < 0.041 and 1.749 - 0.13 * x < z < 1.766 - 0.21 * x)
                )
            )

        faces = [f for f in head.data.polygons if whisker(f.center)]
        ids = sorted({i for f in faces for i in f.vertices})
        lookup = {v: i for i, v in enumerate(ids)}
        points = []
        for i in ids:
            v = head.data.vertices[i]
            weight = max(0, min(1, (1.76 - v.co.z) / 0.044))
            points.append(
                tuple(
                    v.co + v.normal * (0.0035 + 0.012 * weight) + Vector((0, 0.003, -0.011 * weight))
                )
            )
        beard_mesh = make(
            "Jaw beard", points, [[lookup[i] for i in f.vertices] for f in faces], beard, {"Head": 1}
        )
        # Blend the trim into the cheeks instead of a disconnected rim.
        border = beard_mesh.modifiers.new("Beard lining", "SOLIDIFY")
        border.thickness = 0.01
        bpy.context.view_layer.objects.active = beard_mesh
        bpy.ops.object.modifier_apply(modifier=border.name)
        smooth = beard_mesh.modifiers.new("Beard shape", "SUBSURF")
        smooth.levels = 1
        bpy.ops.object.modifier_apply(modifier=smooth.name)
        tube(
            "Lower lip",
            [at(x, 1.738, 0.003) for x in [-0.031, -0.014, 0, 0.014, 0.031]],
            [0.003, 0.006, 0.007, 0.006, 0.003],
            mat("Lip", "#9c6050", 0.64),
            "Head",
        )
        tube(
            "Lip shadow",
            [at(x, 1.745, 0.004) for x in [-0.032, -0.014, 0, 0.014, 0.032]],
            [0.001, 0.002, 0.0025, 0.002, 0.001],
            mat("Lip crease", "#4e2f27", 0.9),
            "Head",
        )
        for s in (-1, 1):
            tube(
                "Moustache",
                [at(0, 1.759), at(0.027 * s, 1.756, 0.005), at(0.045 * s, 1.734, 0.003)],
                [0.006, 0.009, 0.002],
                beard,
                "Head",
            )
    if hero == "anakin":
        # Swept locks extending over the nape of the short MPFB hairstyle.
        for i in range(33):
            a = math.pi * i / 32
            x = 0.103 * math.cos(a)
            y = -0.113 * math.sin(a)
            lock = mat("Locks " + str(i % 3), ["#472f25", "#593a2a", "#4d3429"][i % 3], 0.73)
            z = 1.679 + 0.027 * math.sin(i * 1.7) + 0.026 * abs(math.cos(a))
            sweep = 0.018 * math.cos(i * 0.67)
            tube(
                "Nape",
                [
                    (x * 0.56, y * 0.62, 1.994),
                    (x * 0.91, y * 1.02, 1.932 + 0.036 * math.sin(i)),
                    (x * 1.05 + 0.008, y - 0.019, 1.868),
                    (x * 1.09 + sweep, y - 0.034, 1.807),
                    (x * 0.92 + sweep, y - 0.05, z + 0.031),
                    (x * 1.11 + sweep, y - 0.081, z),
                ],
                [0.008, 0.021, 0.023, 0.024, 0.014, 0.0006],
                lock,
                "Head",
                10,
            )
        scar = mat("Scar", "#915645", 0.81)
        for z in (1.810, 1.882):
            tube(
                "Scar",
                [at(-0.052 + i * 0.002, z + 0.007 * i) for i in range(6)],
                [0.0004, 0.001, 0.0016, 0.0014, 0.001, 0.0004],
                scar,
                "Head",
                6,
            )
    for obj in attachments + [human]:
        bpy.data.objects.remove(obj, do_unlink=True)


def outfit(hero, p):
    # Use the game's articulated gloves, feet, sleeves and trousers below the costume.
    rig.body("lab", dict(p, skin=p["hand"]))
    for obj in list(rig.MESHES):
        if obj.name.startswith(
            ("Belt ", "Utility belt", "Rounded sleeve cap", "Boot shaft", "Boot cuff")
        ):
            rig.MESHES.remove(obj)
            bpy.data.objects.remove(obj, do_unlink=True)
    cloth = rig.MATS["Cloth"]
    leather = rig.MATS["Boot leather"]
    outer = rig.MATS["Tabard"]
    under = mat("Underlayer", p["under"], 0.87)
    buckle = mat("Brushed clasp", "#b49c78" if hero == "mace" else "#9f978c", 0.34, 0.77)

    def torso(v):
        return weights_z(v[2], "Spine", "Hips", 1.16, 0.16)

    def skirt(v):
        if v[2] >= 1:
            return torso(v)
        return weights_z(v[2], "Hips", "UpperLeg_" + ("R" if v[0] > 0 else "L"), 0.817, 0.213)

    hem = {"anakin": 0.63, "obiwan": 0.597, "mace": 0.505}[hero]
    loft(
        "Tunic",
        (0, 0),
        [
            (hem, 0.302, 0.199, 0),
            (hem + 0.015, 0.301, 0.199, 0),
            (0.75, 0.277, 0.189, 0),
            (0.936, 0.232, 0.149, 0),
            (1.012, 0.205, 0.149, 0),
            (1.074, 0.199, 0.145, 0),
            (1.125, 0.211, 0.15, 0),
            (1.15, 0.203, 0.137, 0),
            (1.18, 0.212, 0.146, 0),
            (1.217, 0.212, 0.143, 0),
            (1.405, 0.252, 0.159, 0),
            (1.501, 0.253, 0.138, 0),
            (1.545, 0.218, 0.117, 0),
            (1.588, 0.128, 0.093, 0),
        ],
        cloth,
        skirt,
        48,
        0.039,
    )
    loft(
        "Inner collar",
        (0, 0),
        [
            (1.502, 0.162, 0.131, 0),
            (1.585, 0.137, 0.114, 0),
            (1.642, 0.114, 0.104, 0),
            (1.649, 0.11, 0.101, 0),
            (1.65, 0.064, 0.065, 0),
        ],
        under,
        {"Spine": 1},
        36,
        0.017,
    )
    loft(
        "Mantle",
        (0, 0),
        [
            (1.463, 0.279, 0.134, 0),
            (1.52, 0.283, 0.133, 0),
            (1.56, 0.241, 0.131, 0),
            (1.597, 0.185, 0.122, 0),
            (1.629, 0.131, 0.11, 0),
            (1.631, 0.098, 0.091, 0),
        ],
        cloth,
        torso,
        36,
        0.029,
    )
    # Fold the inside of the crossover in towards the collar.
    make(
        "Inset",
        [
            (-0.095, 0.119, 1.59),
            (0.095, 0.119, 1.59),
            (0.069, 0.153, 1.50),
            (-0.069, 0.153, 1.50),
            (0, 0.172, 1.348),
        ],
        [(0, 1, 2, 3), (3, 2, 4)],
        under,
        {"Spine": 1},
    )
    loft(
        "Sash",
        (0, 0),
        [
            (0.933, 0.246, 0.17, 0),
            (0.957, 0.231, 0.176, 0),
            (1.075, 0.214, 0.16, 0),
            (1.09, 0.213, 0.165, 0),
            (1.101, 0.212, 0.161, 0),
        ],
        under,
        {"Hips": 1},
        36,
        0.023,
    )
    loft(
        "Harness",
        (0, 0),
        [
            (0.954, 0.239, 0.185, 0),
            (0.97, 0.239, 0.185, 0),
            (1.041, 0.23, 0.182, 0),
            (1.06, 0.23, 0.182, 0),
        ],
        leather,
        {"Hips": 1},
        36,
    )
    rounded("Clasp", (0, 0.186, 1.008), (0.102, 0.022, 0.068), buckle, "Hips", 0.007)
    rounded("Inlay", (0, 0.20, 1.008), (0.064, 0.008, 0.043), leather, "Hips", 0.004)
    for s, side in [(-1, "L"), (1, "R")]:
        x = s * 0.31
        # Continuous forearm taper, wrist binding and higher boot rims.
        loft(
            "Bracer",
            (x, 0),
            [
                (0.828, 0.055, 0.058, 0),
                (0.865, 0.061, 0.064, 0),
                (0.995, 0.078, 0.081, 0),
                (1.05, 0.083, 0.086, 0),
            ],
            under,
            {"Forearm_" + side: 1},
            24,
        )
        for z in [0.854, 0.889, 0.964]:
            r = 0.063 + (z - 0.85) * 0.137
            loft(
                "Binding",
                (x, 0),
                [(z, r, r + 0.003, 0), (z + 0.012, r + 0.001, r + 0.004, 0)],
                leather,
                {"Forearm_" + side: 1},
                24,
            )
        if hero == "anakin" and s == 1:
            for part in rig.MESHES:
                if any(
                    g.name.endswith("_R") and g.name.startswith(("Hand", "Finger", "Thumb"))
                    for g in part.vertex_groups
                ):
                    part.data.materials[0] = leather

        def arm(v):
            return weights_z(v[2], "Shoulder_" + side, "Forearm_" + side, 1.16, 0.095)

        volume = 0.89 if hero == "anakin" else 1.07
        loft(
            "Sleeve",
            (x, 0),
            [
                (z, r * volume, r * volume, 0)
                for z, r in [
                    (1.015, 0.088),
                    (1.022, 0.1),
                    (1.055, 0.099),
                    (1.105, 0.092),
                    (1.116, 0.106),
                    (1.141, 0.109),
                    (1.168, 0.1),
                    (1.23, 0.103),
                    (1.266, 0.096),
                    (1.35, 0.101),
                    (1.478, 0.115),
                    (1.519, 0.106),
                    (1.564, 0.078),
                    (1.582, 0.028),
                ]
            ],
            cloth,
            arm,
            28,
            0.054,
        )
        if hero == "anakin" and s > 0:
            loft(
                "Gauntlet",
                (x, 0),
                [
                    (0.786, 0.055, 0.056, 0),
                    (0.85, 0.068, 0.065, 0),
                    (1.09, 0.096, 0.101, 0),
                    (1.12, 0.091, 0.097, 0),
                ],
                leather,
                arm,
                28,
            )
            for z in [0.861, 0.92, 0.98, 1.04]:
                r = 0.075 + (z - 0.861) * 0.14
                loft("Glove strap", (x, 0), [(z, r, r, 0), (z + 0.017, r, r, 0)], outer, arm, 24)
        for i in range(2):
            rounded(
                "Case",
                (s * (0.138 + i * 0.066), 0.156 - i * 0.049, 1.01),
                (0.082, 0.057, 0.10),
                leather,
                "Hips",
                0.011,
            )
            rounded(
                "Stud",
                (s * (0.138 + i * 0.066), 0.187 - i * 0.049, 1.023),
                (0.013, 0.008, 0.013),
                buckle,
                "Hips",
                0.004,
            )
        # A continuous strip runs over the shoulder down to the rear hem.
        verts = []
        faces = []
        for z, cx, y, width in [
            (hem - 0.041, 0.149, 0.189, 0.155),
            (0.782, 0.142, 0.176, 0.142),
            (0.936, 0.124, 0.148, 0.135),
            (0.98, 0.103, 0.128, 0.122),
            (1.059, 0.107, 0.131, 0.125),
            (1.11, 0.111, 0.155, 0.123),
            (1.26, 0.128, 0.151, 0.135),
            (1.415, 0.165, 0.146, 0.153),
            (1.525, 0.178, 0.124, 0.159),
            (1.572, 0.189, 0.101, 0.17),
            (1.604, 0.194, 0, 0.169),
            (1.565, 0.188, -0.088, 0.174),
            (1.447, 0.148, -0.151, 0.144),
            (1.15, 0.105, -0.153, 0.137),
            (1.008, 0.096, -0.135, 0.121),
            (0.931, 0.114, -0.155, 0.129),
            (0.78, 0.144, -0.174, 0.138),
            (hem - 0.028, 0.154, -0.19, 0.142),
        ]:
            for j in range(13):
                u = j / 12 - 0.5
                verts.append(
                    (
                        s * cx + u * width,
                        y * (1 - s * u * 0.38) + 0.004 * math.cos(u * math.tau * 3),
                        z,
                    )
                )
        for j in range(len(verts) // 13 - 1):
            for k in range(12):
                a = j * 13 + k
                faces.append((a, a + 13, a + 14, a + 1))
        make("Tabard", verts, faces, outer, skirt)
        tube(
            "Lapel",
            [
                (s * 0.095, 0.052, 1.632),
                (s * 0.076, 0.119, 1.548),
                (s * 0.041, 0.154, 1.457),
                (-s * 0.011, 0.168, 1.356),
                (-s * 0.082, 0.139, 1.216),
            ],
            [0.019, 0.022, 0.022, 0.017, 0.006],
            outer,
            "Spine",
            16,
        )
        loft(
            "Boot",
            (s * 0.135, 0),
            [
                (0.076, 0.079, 0.094, 0.029),
                (0.161, 0.076, 0.081, 0.01),
                (0.209, 0.072, 0.077, 0),
                (0.228, 0.078, 0.082, 0),
                (0.245, 0.074, 0.081, 0),
                (0.414, 0.09, 0.096, 0),
                (0.45, 0.088, 0.096, 0),
                (0.457, 0.096, 0.098, 0),
                (0.479, 0.094, 0.098, 0),
            ],
            leather,
            {"LowerLeg_" + side: 1},
            24,
        )


def fabric(hero):
    # Physical-scale box projection on the finished panels. Keep MPFB's original head UVs.
    n = 256
    y, x = np.indices((n, n))
    noise = np.random.default_rng(140)
    grain = noise.normal(0, 0.034, (n, n))
    weave = 0.89 + grain + 0.042 * np.cos(x * math.pi / 2) + 0.038 * np.cos((x + y * 2) * math.pi / 4)
    for name in ("Cloth", "Tabard", "Boot leather", "Underlayer", "Beard"):
        if name not in rig.MATS:
            continue
        surface = rig.MATS[name]
        worn = name == "Boot leather" or (name == "Tabard" and hero == "anakin")
        surface.roughness = 0.48 if worn else 0.84
        bsdf = surface.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value = surface.roughness
        base = np.array(bsdf.inputs["Base Color"].default_value)
        tex = bpy.data.images.new(name + " grain", n, n, alpha=False)
        tone = 0.91 + grain if worn else weave
        if name == "Beard":
            tone = 0.81 + grain * 3 + 0.079 * np.cos(x * math.pi / 2)
        values = np.ones((n, n, 4), dtype=np.float32)
        values[:, :, :3] = np.clip(tone[:, :, None] * base[:3] ** (1 / 2.2), 0, 1)
        tex.pixels.foreach_set(values.ravel())
        tex.pack()
        node = surface.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = tex
        surface.node_tree.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
        for obj in rig.MESHES:
            if obj.data.materials[0] != surface:
                continue
            mesh = obj.data
            mesh.update()
            uv = mesh.uv_layers.active or mesh.uv_layers.new()
            for face in mesh.polygons:
                axis = max(range(3), key=lambda j: abs(face.normal[j]))
                for i in face.loop_indices:
                    v = mesh.vertices[mesh.loops[i].vertex_index].co
                    u = v.y if axis == 0 else v.x
                    w = v.y if axis == 2 else v.z
                    uv.data[i].uv = (u * 2.1, w * 2.1)


def model(hero, p):
    portrait(hero, p)
    outfit(hero, p)
    fabric(hero)


for hero, profile in CAST.items():
    rig.build(hero, profile, model=model, output=OUTPUT / ("lab-" + hero + ".glb"))
