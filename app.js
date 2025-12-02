import { buildProgramFromSources, loadShadersFromURLS, setupWebGL } from '../../libs/utils.js';
import { length, flatten, inverse, mult, normalMatrix, perspective, lookAt, vec4, vec3, vec2, subtract, add, scale, rotate, normalize, cross } from '../../libs/MV.js';

import * as dat from '../../libs/dat.gui.module.js';

import * as CUBE from '../../libs/objects/cube.js';
import * as TORUS from '../../libs/objects/torus.js';
import * as STACK from '../../libs/stack.js';
import * as BUNNY from '../../libs/objects/bunny.js';
import * as CYLINDER from '../../libs/objects/cylinder.js';



const MAX_LIGHTS = 3;


function createDefaultLight() {
  return {
    enabled: true,
    // 0 = ponto, 1 = direcional, 2 = spotlight
    type: 2,  // Começa como spotlight
    ambient: [50, 50, 50],
    diffuse: [60, 60, 60],
    specular: [78, 69, 35],
    position: [0.0, 0.0, 0.0, 1.0],
    direction: [0.0, 0.0, -1.0],
    aperture: 12.0, 
    cutoff: 10.0,
    constantAtt: 1.0,
    linearAtt: 0.0,
    quadraticAtt: 0.0,
    followCamera: true,
        isInCameraSpace: true  // Começa no espaço da câmara porque followCamera é true
  };
}

function createInitialExtraLights() {
    return [{
        enabled: true,
        // 0 = ponto, 1 = direcional, 2 = spotlight
        type: 0,
        ambient: [50, 50, 50],
        diffuse: [60, 60, 60],
        specular: [200, 200, 200],
        position: [0.97, 10.0, -3.93, 1.0],
        direction: [0.0, 0.0, -1.0],
        aperture: 30.0, 
        cutoff: 10.0,
        constantAtt: 1.0,
        linearAtt: 0.0,
        quadraticAtt: 0.0,
        followCamera: false,
        isInCameraSpace: false
    },
    {
        enabled: true,
        // 0 = ponto, 1 = direcional, 2 = spotlight
        type: 1,
        ambient: [50, 50, 50],
        diffuse: [60, 60, 60],
        specular: [200, 200, 200],
        position: [0.0, 0.0, 0.0, 1.0],
        direction: [0.32, 0.0, -0.26],
        aperture: 30.0, 
        cutoff: 10.0,
        constantAtt: 1.0,
        linearAtt: 0.0,
        quadraticAtt: 0.0,
        followCamera: false,
        isInCameraSpace: false
    }]
}

let lights = [ createDefaultLight(), ...createInitialExtraLights() ];
let gui;
let lightsFolder;
let program;

let canvas, gl, aspect;

let camera = {
  eye: vec3(0, 2, 8),
  at: vec3(0, 0, 0),
  up: vec3(0, 1, 0),
  fovy: 45,
  near: 0.1,
  far: 20
};

const INITIAL_CAMERA_STATE = JSON.parse(JSON.stringify(camera));


let flags = {
  depthTest: true,
  backfaceCulling: true,
  shading: 'phong' // 'phong' ou 'gouraud'
};

// Materiais para cada objeto (0..255 para cada componente das cores)
let bunnyMaterial = {
  Ka: [180, 88, 88],
  Kd: [219, 185, 185],
  Ks: [255, 255, 255],
  shininess: 256.0
};

let floorMaterial = {
  Ka: [255, 150, 56],
  Kd: [84, 84, 84],
  Ks: [8, 8, 8],
  shininess: 1.0
};

let torusMaterial = {
  Ka: [61, 134, 43],
  Kd: [200, 200, 200],
  Ks: [255, 255, 255],
  shininess: 256.0
};

let cubeMaterial = {
  Ka: [182, 67, 70],
  Kd: [183, 36, 36],
  Ks: [255, 255, 255],
  shininess: 256.0
};

let cylinderMaterial = {
  Ka: [0, 125, 92],
  Kd: [200, 200, 200],
  Ks: [255, 255, 255],
  shininess: 256.0
};

// placeholders para localizações de uniforms
const U_LOC = {};

function setupKeyControls() {
    const SPEED = 0.1;
    
    // Calcula o vetor de movimento para frente/trás e esquerda/direita
    window.addEventListener('keydown', function (event) {
        const key = event.key.toLowerCase();
        let forward = normalize(subtract(camera.at, camera.eye));
        let right = normalize(cross(forward, camera.up));
        let up_move = camera.up;

        let moveVector = vec3(0, 0, 0);

        // Movimento
        if (key === 'w') { // Frente
            moveVector = add(moveVector, scale(SPEED, up_move));
        } else if (key === 's') { // Trás
            moveVector = add(moveVector, scale(-SPEED, up_move));
        } else if (key === 'a') { // Esquerda
            moveVector = add(moveVector, scale(-SPEED, right));
        } else if (key === 'd') { // Direita
            moveVector = add(moveVector, scale(SPEED, right));
        }

        // Se houve movimento, aplica aos vetores eye e at
        if (length(moveVector) > 0.001) {
            camera.eye = add(camera.eye, moveVector);
            camera.at = add(camera.at, moveVector);
            event.preventDefault();
        }
        
        // Reset
        if (key === 'r') {
            resetCamera();
        }
    });
}

function setupGui() {
    gui = new dat.GUI();

    const optionsFolder = gui.addFolder("Options");
    optionsFolder.add(flags, "depthTest").name("Depth test").onChange(v => {
        if (v) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
    });
    optionsFolder.add(flags, "backfaceCulling").name("Backface culling").onChange(v => {
        if (v) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE);
    });
    optionsFolder.add(flags, "shading", ['phong', 'gouraud']).name("Shading Mode");

    // pasta da câmara
    const cameraGui = gui.addFolder("Camera");
    cameraGui.add(camera, "fovy").min(1).max(179).step(1).listen();
    cameraGui.add(camera, "near").min(0.01).max(20).step(0.01).listen().onChange(function (v) {
        camera.near = Math.min(camera.far - 0.5, v);
    });
    cameraGui.add(camera, "far").min(0.5).max(20).step(0.01).listen().onChange(function (v) {
        camera.far = Math.max(camera.near + 0.5, v);
    });

    const eye = cameraGui.addFolder("eye");
    eye.add(camera.eye, 0).step(0.05).min(-20).max(20).listen().name("x");
    eye.add(camera.eye, 1).step(0.05).min(-20).max(20).listen().name("y");
    eye.add(camera.eye, 2).step(0.05).min(-20).max(20).listen().name("z");

    const at = cameraGui.addFolder("at");
    at.add(camera.at, 0).step(0.05).min(-10).max(10).listen().name("x");
    at.add(camera.at, 1).step(0.05).min(-10).max(10).listen().name("y");
    at.add(camera.at, 2).step(0.05).min(-10).max(10).listen().name("z");

    const up = cameraGui.addFolder("up");
    up.add(camera.up, 0).step(0.01).min(-1).max(1).listen().name("x");
    up.add(camera.up, 1).step(0.01).min(-1).max(1).listen().name("y");
    up.add(camera.up, 2).step(0.01).min(-1).max(1).listen().name("z");

    // pasta de Materiais
    const materialsFolder = gui.addFolder("Materials");
    
    // material do Chão
    const floorMatGui = materialsFolder.addFolder("Floor");
    floorMatGui.addColor(floorMaterial, "Ka").name("Ka (ambient)");
    floorMatGui.addColor(floorMaterial, "Kd").name("Kd (diffuse)");
    floorMatGui.addColor(floorMaterial, "Ks").name("Ks (specular)");
    floorMatGui.add(floorMaterial, "shininess").min(1).max(256).step(1);
    
    // material do Coelho (Bunny)
    const bunnyMatGui = materialsFolder.addFolder("Bunny");
    bunnyMatGui.addColor(bunnyMaterial, "Ka").name("Ka (ambient)");
    bunnyMatGui.addColor(bunnyMaterial, "Kd").name("Kd (diffuse)");
    bunnyMatGui.addColor(bunnyMaterial, "Ks").name("Ks (specular)");
    bunnyMatGui.add(bunnyMaterial, "shininess").min(1).max(256).step(1);
    
    // material do Toro
    const torusMatGui = materialsFolder.addFolder("Torus");
    torusMatGui.addColor(torusMaterial, "Ka").name("Ka (ambient)");
    torusMatGui.addColor(torusMaterial, "Kd").name("Kd (diffuse)");
    torusMatGui.addColor(torusMaterial, "Ks").name("Ks (specular)");
    torusMatGui.add(torusMaterial, "shininess").min(1).max(256).step(1);
    
    // material do Cubo
    const cubeMatGui = materialsFolder.addFolder("Cube");
    cubeMatGui.addColor(cubeMaterial, "Ka").name("Ka (ambient)");
    cubeMatGui.addColor(cubeMaterial, "Kd").name("Kd (diffuse)");
    cubeMatGui.addColor(cubeMaterial, "Ks").name("Ks (specular)");
    cubeMatGui.add(cubeMaterial, "shininess").min(1).max(256).step(1);
    
    // material do Cilindro
    const cylinderMatGui = materialsFolder.addFolder("Cylinder");
    cylinderMatGui.addColor(cylinderMaterial, "Ka").name("Ka (ambient)");
    cylinderMatGui.addColor(cylinderMaterial, "Kd").name("Kd (diffuse)");
    cylinderMatGui.addColor(cylinderMaterial, "Ks").name("Ks (specular)");
    cylinderMatGui.add(cylinderMaterial, "shininess").min(1).max(256).step(1);

    const guiContainer = gui.domElement;

    guiContainer.addEventListener('wheel', (event) => {
        event.stopPropagation(); 
    });

    // pasta de Luzes + controlos para adicionar/remover luzes
    lightsFolder = gui.addFolder("Lights");
    lightsFolder.add({ addLight: addLight }, "addLight").name("Add light");
    lightsFolder.add({ removeLight: removeLight }, "removeLight").name("Remove light");
    syncLightsGui(); // cria a UI para as luzes existentes
}

// cria GUI para cada luz (e re-cria quando muda)
function syncLightsGui() {
    // remove pastas antigas de luzes
    const children = lightsFolder.__folders ? Object.keys(lightsFolder.__folders) : [];
    children.forEach(name => {
        lightsFolder.removeFolder ? lightsFolder.removeFolder(lightsFolder.__folders[name]) : delete lightsFolder.__folders[name];
    });

    // para cada luz cria uma pasta
    for (let i = 0; i < lights.length; i++) {
        (function (idx) {
            const L = lights[idx];
            const lf = lightsFolder.addFolder("Light" + idx);

            lf.add(L, "enabled").name("enabled");
            lf.add(L, "type", { Point: 0, Directional: 1, Spotlight: 2 }).name("type").onChange((newType) => {
                // Converte para número para garantir comparação correta
                L.type = parseInt(newType);
                
                // Ao mudar para longe do spotlight, desativa followCamera
                if (L.type !== 2) {
                    L.followCamera = false;
                    L.isInCameraSpace = false;
                    L.position = [0.0, 4.0, 0.0, 1.0];
                    L.direction = [0.0, -1.0, 0.0];
                }

                syncLightsGui();
            });

            if (L.type === 2) {
                lf.add(L, "followCamera").name("Follow Camera").onChange((val) => {
                    if (val) {
                        // Mudar para o espaço da câmara
                        L.isInCameraSpace = true;
                        L.position = [0.0, 0.0, 0.0, 1.0];
                        L.direction = [0.0, 0.0, -1.0];
                    } else {
                        // Mudar para o espaço do mundo com valores default
                        L.isInCameraSpace = false;
                        L.position = [0.0, 4.0, 0.0, 1.0];
                        L.direction = [0.0, -1.0, 0.0];
                    }
                    syncLightsGui();
                });
                lf.add(L, "aperture").min(0).max(90).step(1).name("aperture (deg)");
                lf.add(L, "cutoff").min(0).max(50).step(0.1).name("cutoff (exp)");
            }

            // Alternância de espaço de coordenadas. Ocultar apenas para spotlights que seguem a câmara
            if (!(L.type === 2 && L.followCamera)) {
                lf.add(L, "isInCameraSpace").name("Camera Space").onChange((val) => {
                    if (!val) {
                        // Mudança para espaço do mundo. Repor valores default
                        L.position = [0.0, 4.0, 0.0, 1.0];
                        L.direction = [0.0, -1.0, 0.0];
                    } else {
                        // Mudança para espaço da câmara. Repor valores default
                        L.position = [0.0, 0.0, 0.0, 1.0];
                        L.direction = [0.0, 0.0, -1.0];
                    }
                    syncLightsGui();
                });
            }

            lf.add(L, "constantAtt").min(0).max(5).step(0.01).name("constantAtt");
            lf.add(L, "linearAtt").min(0).max(5).step(0.01).name("linearAtt");
            lf.add(L, "quadraticAtt").min(0).max(5).step(0.01).name("quadraticAtt");

            // Controlos de posição (editáveis quando não segue a câmara)
            const canEditPosition = (L.type !== 2 || !L.followCamera);
            if (canEditPosition) {
                const posFolder = lf.addFolder("position");
                posFolder.add(L.position, 0).step(0.01).min(-15).max(15).listen().name("x");
                posFolder.add(L.position, 1).step(0.01).min(-5).max(10).listen().name("y");
                posFolder.add(L.position, 2).step(0.01).min(-15).max(15).listen().name("z");
                posFolder.add(L.position, 3).name("w").listen().domElement.style.pointerEvents = "none";
            } else {
                const posFolder = lf.addFolder("position");
                posFolder.add(L.position, 0).name("x").listen().domElement.style.pointerEvents = "none";
                posFolder.add(L.position, 1).name("y").listen().domElement.style.pointerEvents = "none";
                posFolder.add(L.position, 2).name("z").listen().domElement.style.pointerEvents = "none";
                posFolder.add(L.position, 3).name("w").listen().domElement.style.pointerEvents = "none";
            }

            // Controlos de direção (editáveis para luzes direcionais e spotlights que não estão a seguir a câmara))
            const canEditDirection = (L.type == 1 || (L.type == 2 && !L.followCamera));
            if (canEditDirection) {
                const dirFolder = lf.addFolder("direction");
                dirFolder.add(L.direction, 0).step(0.01).min(-1).max(1).listen().name("x");
                dirFolder.add(L.direction, 1).step(0.01).min(-1).max(1).listen().name("y");
                dirFolder.add(L.direction, 2).step(0.01).min(-1).max(1).listen().name("z");
            } else {
                const dirFolder = lf.addFolder("direction");
                dirFolder.add(L.direction, 0).name("x").listen().domElement.style.pointerEvents = "none";
                dirFolder.add(L.direction, 1).name("y").listen().domElement.style.pointerEvents = "none";
                dirFolder.add(L.direction, 2).name("z").listen().domElement.style.pointerEvents = "none";
            }

            lf.addColor(L, "ambient").name("ambient");
            lf.addColor(L, "diffuse").name("diffuse");
            lf.addColor(L, "specular").name("specular");

            lf.open();
        })(i);
    }
}

function updateCameraSpotlight() {
    for (let i = 0; i < lights.length; i++) {
        const L = lights[i];
        // Apenas spotlights podem seguir a câmara
        if (L.type === 2 && L.followCamera) {
            // Define luz no espaço da câmara com a direção a apontar em frente ao longo de -Z
            L.position[0] = 0.0;
            L.position[1] = 0.25; // Colocar a luz um pouco em cima da câmara para ter o efeito de profundidade na projeção sobre os objetos
            L.position[2] = 0.0;
            L.position[3] = 1.0;
            
            L.direction[0] = 0.0;
            L.direction[1] = 0.0;
            L.direction[2] = -1.0;
            
            L.isInCameraSpace = true;
        }
    }
}

function resetCamera() {
    camera.eye = vec3(INITIAL_CAMERA_STATE.eye[0], INITIAL_CAMERA_STATE.eye[1], INITIAL_CAMERA_STATE.eye[2]);
    camera.at = vec3(INITIAL_CAMERA_STATE.at[0], INITIAL_CAMERA_STATE.at[1], INITIAL_CAMERA_STATE.at[2]);
    camera.up = vec3(INITIAL_CAMERA_STATE.up[0], INITIAL_CAMERA_STATE.up[1], INITIAL_CAMERA_STATE.up[2]);
    camera.fovy = INITIAL_CAMERA_STATE.fovy;
    camera.near = INITIAL_CAMERA_STATE.near;
    camera.far = INITIAL_CAMERA_STATE.far;
}

// adiciona uma luz (se ainda houver espaço)
function addLight() {
    if (lights.length >= MAX_LIGHTS) return alert(`Máx. ${MAX_LIGHTS} luzes atingido.`);
    const L = createDefaultLight();
    L.position = [ (lights.length + 1) * 2.0, 4.0, 0.0, 1.0 ];
    L.isInCameraSpace = false;  // Novas luzes começam no espaço do mundo
    L.followCamera = false;     // Começam por não seguir a câmara
    lights.push(L);
    syncLightsGui();
}

// remove a última luz
function removeLight() {
    if (lights.length <= 1) return alert("Deve existir pelo menos 1 luz.");
    lights.pop();
    syncLightsGui();
}

function setup(shaders) {
    canvas = document.getElementById('gl-canvas');
    gl = setupWebGL(canvas);

    aspect = canvas.width / canvas.height;

    CUBE.init(gl);
    TORUS.init(gl);
    BUNNY.init(gl);
    CYLINDER.init(gl);

    program = buildProgramFromSources(gl, shaders['shader.vert'], shaders['shader.frag']);

    setupGui();

    if (flags.depthTest) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
    if (flags.backfaceCulling) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE);
    gl.clearColor(0.0, 0.0, 0.0, 1.0);

    cacheUniformLocations();

    resizeCanvasToFullWindow();
    window.addEventListener('resize', resizeCanvasToFullWindow);

    setupKeyControls();
    requestAnimationFrame(render);
    setupMouseControls();
}

function cacheUniformLocations() {
    // matrizes
    U_LOC.u_model_view = gl.getUniformLocation(program, "u_model_view");
    U_LOC.u_projection = gl.getUniformLocation(program, "u_projection");
    U_LOC.u_normals = gl.getUniformLocation(program, "u_normals");

    // modo de shading
    U_LOC.u_shading_mode = gl.getUniformLocation(program, "u_shading_mode"); // 0=gouraud,1=phong

    U_LOC.u_material_Ka = gl.getUniformLocation(program, "u_material.Ka");
    U_LOC.u_material_Kd = gl.getUniformLocation(program, "u_material.Kd");
    U_LOC.u_material_Ks = gl.getUniformLocation(program, "u_material.Ks");
    U_LOC.u_material_shininess = gl.getUniformLocation(program, "u_material.shininess");

    // luzes
    U_LOC.u_n_lights = gl.getUniformLocation(program, "u_n_lights");
}

function resizeCanvasToFullWindow() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    aspect = canvas.width / canvas.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
}

function setupMouseControls() {
    let down = false;
    let lastX = 0, lastY = 0;

    function inCameraSpace(m, mView) {
        const mInvView = inverse(mView);
        return mult(mInvView, mult(m, mView));
    }

    canvas.addEventListener('mousemove', function (event) {
        if (!down) return;
        const dx = event.offsetX - lastX;
        const dy = event.offsetY - lastY;
        if (dx === 0 && dy === 0) return;

        const d = vec2(dx, dy);
        const axis = vec3(-dy, -dx, 0);
        const rotation = rotate(0.5 * length(d), axis);

        // recalcula a mView da câmara
        const mView = lookAt(camera.eye, camera.at, camera.up);

        let eyeAt = subtract(camera.eye, camera.at);
        eyeAt = vec4(eyeAt[0], eyeAt[1], eyeAt[2], 0);
        let newUp = vec4(camera.up[0], camera.up[1], camera.up[2], 0);

        eyeAt = mult(inCameraSpace(rotation, mView), eyeAt);
        newUp = mult(inCameraSpace(rotation, mView), newUp);

        camera.eye[0] = camera.at[0] + eyeAt[0];
        camera.eye[1] = camera.at[1] + eyeAt[1];
        camera.eye[2] = camera.at[2] + eyeAt[2];

        camera.up[0] = newUp[0];
        camera.up[1] = newUp[1];
        camera.up[2] = newUp[2];

        lastX = event.offsetX;
        lastY = event.offsetY;
    });

    canvas.addEventListener('mousedown', function (event) {
        down = true;
        lastX = event.offsetX;
        lastY = event.offsetY;
    });

    canvas.addEventListener('mouseup', function (event) {
        down = false;
    });

    // roda do rato: zoom / deslocamento
    window.addEventListener('wheel', function (event) {
        if (!event.altKey && !event.metaKey && !event.ctrlKey) { 
        const factor = 1 - event.deltaY / 1000;
        camera.fovy = Math.max(1, Math.min(100, camera.fovy * factor));
        }
        else if (event.metaKey || event.ctrlKey) {
        const offset = event.deltaY / 1000;
        const dir = normalize(subtract(camera.at, camera.eye));
        const ce = add(camera.eye, scale(offset, dir));
        const ca = add(camera.at, scale(offset, dir));
        camera.eye[0] = ce[0];
        camera.eye[1] = ce[1];
        camera.eye[2] = ce[2];
        if (event.ctrlKey) {
            camera.at[0] = ca[0];
            camera.at[1] = ca[1];
            camera.at[2] = ca[2];
        }
        }
    });
}


let mView, mProjection;

function render(t) {
    requestAnimationFrame(render);

    updateCameraSpotlight();

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);

    // calcular matrizes da câmara
    mView = lookAt(camera.eye, camera.at, camera.up);
    STACK.loadMatrix(mView);

    mProjection = perspective(camera.fovy, aspect, camera.near, camera.far);

    // enviar matrizes
    gl.uniformMatrix4fv(U_LOC.u_model_view, false, flatten(STACK.modelView()));
    gl.uniformMatrix4fv(U_LOC.u_projection, false, flatten(mProjection));
    gl.uniformMatrix4fv(U_LOC.u_normals, false, flatten(normalMatrix(STACK.modelView())));

    // uniform do modo de shading: 0 = gouraud, 1 = phong
    const shadeMode = (flags.shading === 'gouraud') ? 0 : 1;
    if (U_LOC.u_shading_mode) gl.uniform1i(U_LOC.u_shading_mode, shadeMode);

    // enviar material do Bunny
    gl.uniform3fv(U_LOC.u_material_Ka, new Float32Array(bunnyMaterial.Ka));
    gl.uniform3fv(U_LOC.u_material_Kd, new Float32Array(bunnyMaterial.Kd));
    gl.uniform3fv(U_LOC.u_material_Ks, new Float32Array(bunnyMaterial.Ks));
    gl.uniform1f(U_LOC.u_material_shininess, bunnyMaterial.shininess);

    // enviar as luzes. LEMBRAR: SHADERS TÊM DE RECEBER SEMPRE NO ESPAÇO DA CÂMARA
    gl.uniform1i(U_LOC.u_n_lights, lights.length);

    for (let i = 0; i < lights.length; i++) {
        const L = lights[i];
        const base = `u_lights[${i}].`;

        // enabled / type
        gl.uniform1i(gl.getUniformLocation(program, base + "enabled"), L.enabled ? 1 : 0);
        gl.uniform1i(gl.getUniformLocation(program, base + "type"), L.type);

        // Cores (0..255)
        gl.uniform3fv(gl.getUniformLocation(program, base + "ambient"), new Float32Array(L.ambient));
        gl.uniform3fv(gl.getUniformLocation(program, base + "diffuse"), new Float32Array(L.diffuse));
        gl.uniform3fv(gl.getUniformLocation(program, base + "specular"), new Float32Array(L.specular));

        // Transformar para o espaço da câmara se necessário
        let pos_cam, ndir;
        
        const cameraViewMatrix = lookAt(camera.eye, camera.at, camera.up);
        
        if (L.isInCameraSpace) {
            // Luz definida no espaço da câmara (por ex., spotlight que segue a câmara)
            // Para luzes em espaço de câmara, posição e direção são relativas à câmara
            // Enviamos diretamente porque já estão no sistema de coordenadas correto
            pos_cam = vec4(L.position[0], L.position[1], L.position[2], L.position[3]);
            ndir = [L.direction[0], L.direction[1], L.direction[2]];
        } else {
            // Luz está no espaço do mundo portanto temos de transformar para o espaço da câmara
            
            // Transformar posição (mundo -> espaço da câmara)
            const pos_world = vec4(L.position[0], L.position[1], L.position[2], L.position[3]);
            pos_cam = mult(cameraViewMatrix, pos_world);

            // Transformar direção (mundo -> espaço da câmara)
            const dir_world = vec4(L.direction[0], L.direction[1], L.direction[2], 0.0);
            const dir_cam4 = mult(cameraViewMatrix, dir_world);
            ndir = [dir_cam4[0], dir_cam4[1], dir_cam4[2]];
        }
        
        // Normalizar direção
        ndir = normalize(vec3(ndir[0], ndir[1], ndir[2]));

        gl.uniform4fv(gl.getUniformLocation(program, base + "position"), flatten(pos_cam));
        gl.uniform3fv(gl.getUniformLocation(program, base + "direction"), flatten(ndir));

        // Passar os parâmetros do spotlight e a atenuação
        gl.uniform1f(gl.getUniformLocation(program, base + "aperture"), L.aperture * Math.PI / 180.0);
        gl.uniform1f(gl.getUniformLocation(program, base + "cutoff"), L.cutoff);

        gl.uniform1f(gl.getUniformLocation(program, base + "constantAtt"), L.constantAtt);
        gl.uniform1f(gl.getUniformLocation(program, base + "linearAtt"), L.linearAtt);
        gl.uniform1f(gl.getUniformLocation(program, base + "quadraticAtt"), L.quadraticAtt);
    }

    drawScene();
}

function drawScene() {
    // Floor
    STACK.pushMatrix();
    STACK.multTranslation([0, -0.25, 0]);
    STACK.multScale([8.0, 0.5, 8.0]);
    gl.uniform3fv(U_LOC.u_material_Ka, new Float32Array(floorMaterial.Ka));
    gl.uniform3fv(U_LOC.u_material_Kd, new Float32Array(floorMaterial.Kd));
    gl.uniform3fv(U_LOC.u_material_Ks, new Float32Array(floorMaterial.Ks));
    gl.uniform1f(U_LOC.u_material_shininess, floorMaterial.shininess); 

    gl.uniformMatrix4fv(U_LOC.u_model_view, false, flatten(STACK.modelView()));
    gl.uniformMatrix4fv(U_LOC.u_normals, false, flatten(normalMatrix(STACK.modelView())));
    CUBE.draw(gl, program, gl.TRIANGLES);
    STACK.popMatrix();


    // Bunny
    STACK.pushMatrix();
    STACK.multTranslation([1.5, 0.77, 1.5]);
    STACK.multScale([1.6, 1.6, 1.6]);

    gl.uniform3fv(U_LOC.u_material_Ka, new Float32Array(bunnyMaterial.Ka));
    gl.uniform3fv(U_LOC.u_material_Kd, new Float32Array(bunnyMaterial.Kd));
    gl.uniform3fv(U_LOC.u_material_Ks, new Float32Array(bunnyMaterial.Ks));
    gl.uniform1f(U_LOC.u_material_shininess, bunnyMaterial.shininess);

    gl.uniformMatrix4fv(U_LOC.u_model_view, false, flatten(STACK.modelView()));
    gl.uniformMatrix4fv(U_LOC.u_normals, false, flatten(normalMatrix(STACK.modelView())));
    BUNNY.draw(gl, program, gl.TRIANGLES);
    STACK.popMatrix();

    // TORUS
    STACK.pushMatrix();
    STACK.multTranslation([-1.5, 0.27, 1.5]);
    STACK.multScale([1.6, 1.6, 1.6]);

    gl.uniform3fv(U_LOC.u_material_Ka, new Float32Array(torusMaterial.Ka));
    gl.uniform3fv(U_LOC.u_material_Kd, new Float32Array(torusMaterial.Kd));
    gl.uniform3fv(U_LOC.u_material_Ks, new Float32Array(torusMaterial.Ks));
    gl.uniform1f(U_LOC.u_material_shininess, torusMaterial.shininess);

    gl.uniformMatrix4fv(U_LOC.u_model_view, false, flatten(STACK.modelView()));
    gl.uniformMatrix4fv(U_LOC.u_normals, false, flatten(normalMatrix(STACK.modelView())));
    TORUS.draw(gl, program, gl.TRIANGLES);
    STACK.popMatrix();

    // CUBE
    STACK.pushMatrix();
    STACK.multTranslation([-1.5, 0.75, -1.5]);
    STACK.multScale([1.5, 1.5, 1.5]);

    gl.uniform3fv(U_LOC.u_material_Ka, new Float32Array(cubeMaterial.Ka));
    gl.uniform3fv(U_LOC.u_material_Kd, new Float32Array(cubeMaterial.Kd));
    gl.uniform3fv(U_LOC.u_material_Ks, new Float32Array(cubeMaterial.Ks));
    gl.uniform1f(U_LOC.u_material_shininess, cubeMaterial.shininess);

    gl.uniformMatrix4fv(U_LOC.u_model_view, false, flatten(STACK.modelView()));
    gl.uniformMatrix4fv(U_LOC.u_normals, false, flatten(normalMatrix(STACK.modelView())));
    CUBE.draw(gl, program, gl.TRIANGLES);
    STACK.popMatrix();

    // CYLINDER
    STACK.pushMatrix();
    STACK.multTranslation([1.5, 0.80, -1.5]);
    STACK.multScale([1.6, 1.6, 1.6]);

    gl.uniform3fv(U_LOC.u_material_Ka, new Float32Array(cylinderMaterial.Ka));
    gl.uniform3fv(U_LOC.u_material_Kd, new Float32Array(cylinderMaterial.Kd));
    gl.uniform3fv(U_LOC.u_material_Ks, new Float32Array(cylinderMaterial.Ks));
    gl.uniform1f(U_LOC.u_material_shininess, cylinderMaterial.shininess);

    gl.uniformMatrix4fv(U_LOC.u_model_view, false, flatten(STACK.modelView()));
    gl.uniformMatrix4fv(U_LOC.u_normals, false, flatten(normalMatrix(STACK.modelView())));
    CYLINDER.draw(gl, program, gl.TRIANGLES);
    STACK.popMatrix();
}


const urls = ['shader.vert', 'shader.frag'];
loadShadersFromURLS(urls).then(shaders => setup(shaders));
