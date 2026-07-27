<div align="center">

# WebGL Lighting Engine

**An interactive real-time lighting engine featuring multiple light types, configurable materials and Gouraud and Phong shading.**

![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-black?logo=javascript)
![WebGL](https://img.shields.io/badge/WebGL-Real--Time%203D-990000?logo=webgl)
![GLSL](https://img.shields.io/badge/Shaders-GLSL-5586A4)
![Computer Graphics](https://img.shields.io/badge/Project-Computer%20Graphics-555555)

</div>

<img width="1920" height="989" alt="Captura de ecrã 2026-07-27, às 19 26 23" src="https://github.com/user-attachments/assets/548a71be-39b9-4212-bb81-6e8dcc290c4d" />


## Overview

WebGL Lighting Engine is an interactive computer graphics project developed with WebGL, GLSL and vanilla JavaScript.

The application renders a scene containing objects with different geometric and surface characteristics, including a Stanford bunny, torus, cube, cylinder and floor. Each object has an independently configurable material, making it possible to observe how different lighting parameters affect curved and flat surfaces.

A graphical control panel allows the user to modify the camera, rendering options, materials and light sources in real time.

## Interactive Demo

<img width="800" height="450" alt="gif-projeto-iluminao-ezgif com-video-to-gif-converter" src="https://github.com/user-attachments/assets/d6be4bd7-9ae0-4d7b-ad59-21a571eb27c7" />


The demonstration shows how lighting, shading and material properties can be changed during execution without restarting the application.

## Features

### Lighting

- Support for up to three simultaneous light sources
- Point lights
- Directional lights
- Spotlights
- Individual light activation and deactivation
- Dynamic addition and removal of lights
- Configurable ambient, diffuse and specular components
- Constant, linear and quadratic attenuation
- Configurable spotlight aperture
- Configurable spotlight cutoff exponent
- Light positions defined in world or camera coordinates
- Camera-following spotlight mode
- Independent position and direction controls

### Materials

Each object has an independently configurable material containing:

- Ambient reflection coefficient — `Ka`
- Diffuse reflection coefficient — `Kd`
- Specular reflection coefficient — `Ks`
- Surface shininess

Materials can be edited individually for the:

- Stanford bunny
- Torus
- Cube
- Cylinder
- Floor

### Rendering

- Gouraud shading
- Phong shading
- Real-time switching between shading modes
- Ambient, diffuse and specular illumination
- Vertex and fragment shaders written in GLSL
- Depth testing
- Back-face culling
- Perspective projection
- Normal transformation using a normal matrix

## Gouraud and Phong Shading

The engine supports two shading approaches.

With **Gouraud shading**, lighting is calculated at each vertex and the resulting colours are interpolated across the surface.

With **Phong shading**, surface positions and normals are interpolated before the lighting calculation is performed for each fragment. This generally produces smoother highlights, particularly on curved and reflective surfaces.

| Gouraud Shading | Phong Shading |
|:----------------:|:-------------:|
| <img width="1918" height="983" alt="Captura de ecrã 2026-07-27, às 19 29 10" src="https://github.com/user-attachments/assets/04188f4b-4f58-4e42-b083-35c902d733bb" /> | <img width="1919" height="988" alt="Captura de ecrã 2026-07-27, às 19 28 26" src="https://github.com/user-attachments/assets/312a0311-855c-4193-ab20-1ca4485b9f8f" /> |

## Supported Light Types

### Point Light

A point light emits illumination from a defined position. Its intensity can decrease with distance through constant, linear and quadratic attenuation.

### Directional Light

A directional light represents a light source located infinitely far away. Its rays share the same direction and are not affected by distance attenuation.

### Spotlight

A spotlight emits light inside a configurable cone. Its effect depends on its position, direction, aperture and cutoff exponent.

The spotlight can also follow the camera, creating a flashlight-like effect.

| Point Light | Directional Light | Spotlight |
|:-----------:|:-----------------:|:---------:|
| <img width="1918" height="985" alt="Captura de ecrã 2026-07-27, às 19 35 26" src="https://github.com/user-attachments/assets/7f83bd1e-0bdd-4d0f-83eb-c17fe2479ec2" /> | <img width="1916" height="985" alt="Captura de ecrã 2026-07-27, às 19 34 57" src="https://github.com/user-attachments/assets/ff3cefc6-ec37-48f8-921a-cf407fe47b8c" /> | <img width="1913" height="986" alt="Captura de ecrã 2026-07-27, às 19 31 58" src="https://github.com/user-attachments/assets/b82d2945-1136-4279-9de8-883f4e78746f" /> |

## Scene Objects

The demonstration scene combines objects with different geometric properties:

- A detailed Stanford bunny mesh;
- A torus with continuous curved surfaces;
- A cube with flat faces and sharp edges;
- A cylinder combining curved and flat surfaces;
- A large floor plane.

This variety makes it easier to compare diffuse lighting, specular highlights and shading interpolation across different surfaces.

## Interactive Controls

The application uses a `dat.GUI` control panel divided into four main sections.

### Options

- Enable or disable depth testing;
- Enable or disable back-face culling;
- Switch between Gouraud and Phong shading.

### Camera

- Change the field of view;
- Configure the near and far clipping planes;
- Edit the camera `eye`, `at` and `up` vectors.

### Materials

- Change ambient, diffuse and specular colours;
- Adjust the shininess of each object independently.

### Lights

- Add or remove light sources;
- Select the light type;
- Configure position and direction;
- Change light colours;
- Configure attenuation;
- Control spotlight aperture and cutoff;
- Select world-space or camera-space coordinates;
- Enable a camera-following spotlight.

## Camera Controls

| Action | Control |
|---|---|
| Rotate around the scene | Click and drag |
| Adjust the field of view | Mouse wheel |
| Move sideways | `A` / `D` |
| Move vertically | `W` / `S` |
| Reset the camera | `R` |
| Move the camera forward or backward | `Ctrl` or `Command` + mouse wheel |

## Technical Concepts

The project applies several computer graphics concepts:

- WebGL rendering pipeline
- Vertex and fragment shaders
- Gouraud and Phong shading
- Ambient, diffuse and specular reflection
- Multiple light accumulation
- Point, directional and spotlight sources
- Distance attenuation
- Spotlight cone calculations
- Material reflection coefficients
- Model-view and projection matrices
- Normal matrices
- World-space and camera-space transformations
- Perspective projection
- Interactive camera navigation
- Real-time graphical controls

## Run Locally

The application uses JavaScript modules and loads GLSL shader files dynamically, so it must be executed through a local web server.

```bash
git clone https://github.com/guilhermemartinsesilva/CGI-Lighting-Engine.git
cd CGI-Lighting-Engine
python3 -m http.server 8000
```

Open:

```text
http://localhost:8000
```

## Project Structure

```text
.
├── libs/
│   ├── objects/
│   │   ├── bunny.js
│   │   ├── cube.js
│   │   ├── cylinder.js
│   │   ├── torus.js
│   │   └── ...
│   ├── dat.gui.module.js
│   ├── MV.js
│   ├── stack.js
│   └── utils.js
│
├── shaders/
│   ├── shader.vert
│   └── shader.frag
│
├── app.js
├── index.html
├── style.css
└── README.md
```

## Team

Developed by **Guilherme Silva** and **João Francisco Barata** as a two-person Computer Graphics project.

## Status

The academic project is complete.

Possible future improvements include:

- Shadow mapping;
- Texture support;
- Physically based rendering materials;
- Additional geometric models;
- Visual representation of light positions;
- Browser deployment through GitHub Pages.
