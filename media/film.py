"""Render Blender meshes using a small OpenGL animation stage."""

import os, sys, math, subprocess, base64, io, re, textwrap, wave
from pathlib import Path
from math import sin, cos, pi
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import bpy, moderngl as gl
from mathutils import Matrix as M, Vector as V

W, H = 1920, 1080
ff = "node_modules/ffmpeg-static/ffmpeg.exe"
ctx = gl.create_standalone_context()
fb = ctx.simple_framebuffer((W, H))
fb.use()
prog = ctx.program(
    vertex_shader="""#version 330
uniform mat4 model,view;
in vec3 pos,normal;
out vec3 n;
void main(){n=mat3(transpose(inverse(model)))*normal;gl_Position=view*model*vec4(pos,1);}
""",
    fragment_shader="""#version 330
in vec3 n; uniform vec3 color;out vec4 frag;
void main(){vec3 N=normalize(n);float diffuse=max(0.,dot(N,normalize(vec3(-.55,.8,.6))));
float rim=pow(1.-abs(N.z),3.);
frag=vec4(color*(.74+.34*diffuse)+.065*rim+.065*pow(max(0.,dot(N,normalize(vec3(-.3,.4,1)))),18.),1.);}
""",
)


def mesh(sphere):
    if sphere:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12)
    else:
        bpy.ops.mesh.primitive_cube_add()
    m = bpy.context.object.data
    m.calc_loop_triangles()
    data = np.array(
        [
            list(m.vertices[i].co)
            + list(m.vertices[i].normal if sphere else tri.normal)
            for tri in m.loop_triangles
            for i in tri.vertices
        ],
        dtype="f",
    )
    return ctx.vertex_array(prog, [(ctx.buffer(data), "3f 3f", "pos", "normal")])


ball, cube = mesh(True), mesh(False)
overlay = ctx.program(
    vertex_shader="""#version 330
out vec2 uv;
void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(2.*uv-1.,0,1);uv.y=1.-uv.y;}
""",
    fragment_shader="""#version 330
uniform sampler2D tex;in vec2 uv;out vec4 frag;
void main(){frag=texture(tex,uv);}
""",
)
quad = ctx.vertex_array(overlay, [])
texture = ctx.texture((1280, 720), 4)
logo = Image.open(
    io.BytesIO(
        base64.b64decode(
            Path("public/logo.svg").read_text().split("base64,")[1].split('"')[0]
        )
    )
).convert("RGBA")
mask = Image.new("L", logo.size)
ImageDraw.Draw(mask).ellipse((16, 21, 1238, 1201), fill=255)
logo.putalpha(mask)
navy = "062d65"
white = "fffdf4"
blue = "189fe7"
black = "232038"
amber = "ffb441"
skin = "efaa78"
green = "21ae80"
red = "ee504a"


def mat(m):
    return np.array(m, dtype="f").T.tobytes()


def rot(a, axis="Z"):
    return M.Rotation(a, 4, axis)


T = M.Translation


def obj(p, s, c, shape=ball, r=0):
    m = root @ T(p)
    if r:
        m = m @ (rot(r) if isinstance(r, (int, float)) else r)
    prog["model"].write(mat(m @ M.Diagonal((*s, 1))))
    prog["color"].value = tuple(x / 255 for x in bytes.fromhex(c))
    shape.render()


def box(x, y, z, a, b, d, c, r=0):
    obj((x, y, z), (a, b, d), c, cube, r)


def dot(x, y, z, a, b, d, c, r=0):
    obj((x, y, z), (a, b, d), c, ball, r)


def limb(a, b, w, c):
    p = V(a)
    q = V(b)
    v = q - p
    obj(
        (p + q) * 0.5,
        (w, v.length * 0.57, w),
        c,
        ball,
        V((0, 1, 0)).rotation_difference(v).to_matrix().to_4x4(),
    )


def person(x, z, k, col, t, kind, walk=False, talk=False):
    global root
    phase = sin(t * 5) if walk else 0
    root = T((x, 0.015, z)) @ rot(0.25 * sin(t * 0.7 + kind), "Y") @ M.Scale(k, 4)
    dot(0, 0, 0, 0.59, 0.012, 0.31, "77b699")
    for d in [-1, 1]:
        foot = (d * 0.145, 0.11 + max(0, d * phase) * 0.15, 0.27 * d * phase)
        limb((d * 0.14, 0.81, 0), foot, 0.124, navy)
        dot(foot[0], foot[1], foot[2] + 0.05, 0.142, 0.104, 0.224, white)
    root = root @ T((0, 0.02 * sin(3 * t) + abs(phase) * 0.048, 0))
    dot(0, 1.03, 0, 0.347, 0.502, 0.253, col)
    dot(0, 1.407, 0, 0.137, 0.165, 0.134, skin)
    if kind == 2:
        box(0, 1.17, 0.244, 0.066, 0.021, 0.012, white)
        box(0, 1.17, 0.244, 0.021, 0.066, 0.013, white)
    for d in [-1, 1]:
        up = talk and d == 1 and not walk
        elbow = (d * (0.53 if up else 0.376), 1.06 if up else 0.93, -phase * d * 0.21)
        hand = (
            d * (0.74 + 0.09 * sin(4 * t) if up else 0.416),
            1.32 + 0.15 * sin(3 * t) if up else 0.717,
            0.17 - phase * d * 0.31,
        )
        limb((d * 0.238, 1.292, 0), elbow, 0.115, col)
        limb(elbow, hand, 0.082, skin)
        dot(*hand, 0.11, 0.122, 0.092, skin)
        if up:
            dot(
                hand[0] + 0.026,
                hand[1] + 0.11,
                hand[2],
                0.036,
                0.11,
                0.038,
                skin,
                -0.22,
            )
    root = (
        root @ T((0, 1.816, 0)) @ rot(0.06 * sin(2 * t)) @ rot(0.13 * sin(t * 1.3), "Y")
    )
    hair = black if kind != 2 else navy
    if kind == 2:
        dot(0, -0.05, -0.04, 0.515, 0.646, 0.452, hair)
    dot(0, 0, 0, 0.459, 0.485, 0.427, skin)
    dot(0, 0.208, -0.073, 0.49, 0.375, 0.461, hair)
    for d in [-1, 1]:
        dot(0.447 * d, -0.028, 0, 0.076, 0.106, 0.06, skin)
        dot(0.166 * d, 0.351, 0.254, 0.265, 0.138, 0.178, hair, d * 0.28)
        dot(0.164 * d, 0.085, 0.401, 0.079, 0.019, 0.018, hair, d * -0.12)
        blink = 0.008 if (t + kind * 0.53) % 3 < 0.115 else 0.069
        dot(0.16 * d, -0.024, 0.4, 0.048, blink, 0.031, black)
        if blink > 0.01:
            dot(0.16 * d - 0.009, -0.003, 0.429, 0.013, 0.016, 0.01, white)
        dot(0.27 * d, -0.106, 0.336, 0.065, 0.028, 0.015, "f78e79")
    dot(0, -0.09, 0.417, 0.044, 0.041, 0.035, skin)
    dot(
        0,
        -0.185,
        0.395,
        0.088,
        0.022 + (0.043 * abs(sin(12 * t)) if talk else 0),
        0.022,
        "8e393e",
    )
    root = M.Identity(4)


def sign():
    box(1.65, 0.91, 0, 0.048, 0.91, 0.048, navy)
    dot(1.65, 1.87, 0, 0.73, 0.73, 0.08, red)
    dot(1.65, 1.87, 0.045, 0.623, 0.623, 0.08, white)
    box(1.57, 1.82, 0.129, 0.33, 0.053, 0.03, black)
    box(1.99, 1.82, 0.13, 0.071, 0.054, 0.031, amber)
    box(1.65, 1.87, 0.18, 0.675, 0.063, 0.025, red, -0.785)


phone = ctx.program(
    vertex_shader="""#version 330
uniform mat4 camera;out vec2 uv;
void main(){
uv=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);
gl_Position=camera*vec4(0.77+uv.x*1.46,0.17+uv.y*2.64,.112,1.);
uv.y=1.-uv.y;
}""",
    fragment_shader="""#version 330
in vec2 uv;uniform sampler2D tex;out vec4 frag;
void main(){frag=texture(tex,uv);}""",
)
panel = ctx.vertex_array(phone, [])
screens = []


def scene(i, j, t):
    global root
    root = M.Identity(4)
    fb.clear(0.73, 0.91, 1, 1, depth=1)
    ctx.enable_only(gl.DEPTH_TEST)
    eye = V(
        (
            0.85 * sin(t * 0.42 + j),
            1.98 + 0.18 * cos(t * 0.58),
            6.68 + 0.32 * sin(t * 0.47),
        )
    )
    back = (eye - V((0, 1.42, 0))).normalized()
    right = V((0, 1, 0)).cross(back).normalized()
    v = M((right, back.cross(right), back)).to_4x4() @ T(-eye)
    proj = M(((1.59, 0, 0, 0), (0, 2.83, 0, 0), (0, 0, -1.01, -0.201), (0, 0, -1, 0)))
    prog["view"].write(mat(proj @ v))
    box(0, -0.11, 0, 36, 0.1, 29, "9adbb5")
    box(0, -0.05, 0, 23, 0.047, 1.45, "c3dce0")
    if i == 2:
        box(0, 1.9, -3, 9, 2, 0.1, "ffdea5")
        box(1, 2.2, -2.85, 1.4, 0.94, 0.05, "a7e6fd")
        for a in [-0.45, 1, 2.45]:
            box(a, 2.2, -2.78, 0.044, 1, 0.05, white)
        box(0.5, 0.69, -1.7, 2, 0.65, 0.29, "298f9b")
        box(0.5, 0.38, -1.3, 2, 0.25, 0.48, "48bbbd")
    else:
        for x in [-6, -3, 0, 3, 6]:
            if x == 0 or (x == 3 and i == 1):
                continue
            box(x, 0.93, -4, 1.32, 0.94, 1.13, white if x < 0 else "ffe1a5")
            for d in [-1, 1]:
                box(x + d * 0.724, 2.17, -4, 0.884, 0.097, 1.3, "e66842", -d * 0.48)
                box(x + d * 0.83, 1.13, -2.84, 0.26, 0.326, 0.04, "439dc8")
            box(x, 0.66, -2.83, 0.3, 0.66, 0.06, navy)
            if j == 2:
                box(x, 1.67, -2.8, 0.24, 0.066, 0.03, red)
                box(x, 1.67, -2.79, 0.066, 0.23, 0.03, red)
        for x in [-4.1, -0.39, 4.3]:
            box(x, 1, -2.4, 0.11, 1, 0.11, "87543f")
            dot(x, 2.12, -2.4, 0.72, 1.13, 0.72, "22ad80")
            dot(x + 0.32, 2.65, -2.4, 0.63, 0.72, 0.63, "62cd71")
        for x in [-3, 1]:
            dot(x + sin(t * 0.3), 4, -7, 1.3, 0.38, 0.44, white)
    if i == 0 and j == 1:
        for x in [-0.9, 0.9]:
            box(x, 1.55, -2, 0.075, 1.55, 0.075, navy)
        box(0, 2.95, -2, 1.12, 0.22, 0.089, blue)
        for d in [-1, 1]:
            box(0.45 * d, 1, -2, 0.39, 0.9, 0.07, "ffffff")
    if i == 0 and j == 3:
        dot(-3, 2.52, -4, 1.06, 1.11, 1.07, green)
        box(-3, 3.7, -4, 0.025, 0.34, 0.025, amber)
    if i == 0 and j == 4:
        box(0, 1.86, -5, 1.2, 1.9, 1, white)
        for level in range(4):
            for col in range(3):
                box((col - 1) * 0.68, 0.52 + level * 0.9, -3.98, 0.21, 0.27, 0.03, blue)
    if i == 0 and j == 3:
        x = 4 - (t % 12) * 0.45
        box(x, 0.95, -2, 1.87, 0.685, 0.46, amber)
        for d in [-1, 1]:
            dot(x + d * 1.12, 0.31, -1.55, 0.32, 0.32, 0.12, black)
        for d in range(-2, 3):
            box(x + d * 0.68, 1.19, -1.526, 0.27, 0.27, 0.045, navy)
    start = -1.64 if i != 3 else -2.18
    person(start - max(0, 2.5 - t) * 0.75, 0.1, 1.09, blue, t, 0, t < 2.5, True)
    if i == 3 and j in (1, 2, 5):
        box(0, 1.1, -1, 0.055, 1.1, 0.055, navy)
        dot(0, 2.55, -1, 0.46, 0.46, 0.086, red)
        dot(0, 2.55, -0.96, 0.39, 0.39, 0.09, white)
        box(0, 2.55, -0.852, 0.25, 0.035, 0.022, black)
        box(0, 2.55, -0.821, 0.415, 0.04, 0.02, red, -0.785)
    if i == 1:
        for d in [-1, 1]:
            b = 1 + 0.06 * sin(2.65 * t)
            dot(
                1.17 + d * 0.487,
                1.38,
                0,
                0.445 * b,
                0.846 * b,
                0.464 * b,
                "e76a76",
                d * 0.13,
            )
            limb((1.17, 2.12, 0.42), (1.17 + d * 0.52, 1.62, 0.49), 0.078, white)
            for k in range(3):
                limb(
                    (1.17 + d * 0.52, 1.68 - 0.18 * k, 0.49),
                    (1.17 + d * (0.52 + 0.19 * (-1) ** k), 1.42 - 0.18 * k, 0.49),
                    0.041,
                    white,
                )
        limb((1.17, 2.86, 0.41), (1.17, 2.06, 0.42), 0.114, "f8cdab")
        if 0 < j < 5:
            for k in range(24):
                a = (t * 0.4 + k / 24) % 1
                dot(
                    1.17 + sin(k * 74) * a * 0.83,
                    2.87 - 2.1 * a,
                    0.601,
                    0.046,
                    0.05,
                    0.045,
                    amber if k % 2 else "64728a",
                )
    elif i == 2:
        person(0.13, 0.43, 0.75, amber, t, 1)
        person(2, 0, 1.14, green, t, 3, False, j > 2)
        if j < 3:
            box(1.42, 0.85, 0.18, 0.16, 0.032, 0.03, white)
            for k in range(14):
                a = (t * 0.26 + k / 14) % 1
                s = 0.038 + a * 0.057
                dot(
                    1.28 - a * 1.5 + 0.09 * sin(18 * a),
                    0.85 + a * 1.24,
                    0.51,
                    s,
                    s,
                    s,
                    "a3a6ae",
                )
    elif i == 4:
        box(1.5, 1.49, 0, 0.794, 1.43, 0.078, navy)
        if not screens:
            for idx in range(6):
                img = Image.open("media/screens/" + str(idx) + ".png").convert("RGB")
                screens.append(ctx.texture(img.size, 3, img.tobytes()))
        phone["camera"].write(mat(proj @ v))
        screens[j].use()
        panel.render(gl.TRIANGLE_STRIP, vertices=4)
        dot(2.13, 0.55 + (1 + sin(t * 1.5)) * 0.62, 0.235, 0.082, 0.082, 0.065, amber)
    elif i == 3:
        person(-0.65, 0, 0.854, amber, t, 1)
        person(0.65, 0, 1.065, green, t, 2, False, True)
        person(2.19, 0, 1.12, "9959bb", t, 3)
    else:
        sign()
    ctx.enable_only(gl.BLEND)
    ctx.blend_func = gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA
    texture.use()
    quad.render(gl.TRIANGLES, vertices=3)
    return fb.read(components=3, alignment=1)
