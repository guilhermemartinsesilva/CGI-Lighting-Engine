precision mediump float;
precision mediump int;

const int MAX_LIGHTS = 3;

struct LightInfo {
    vec3 ambient;
    vec3 diffuse;
    vec3 specular;

    vec4 position;
    vec3 direction;
    int type;           
    float aperture;
    float cutoff;
    float constantAtt;
    float linearAtt;
    float quadraticAtt;
    int enabled;
};

struct MaterialInfo {
    vec3 Ka;
    vec3 Kd;
    vec3 Ks;
    float shininess;
};

attribute vec3 a_position;
attribute vec3 a_normal;

uniform mat4 u_model_view;
uniform mat4 u_projection;
uniform mat4 u_normals;

uniform int u_n_lights;
uniform int u_shading_mode;

uniform MaterialInfo u_material;
uniform LightInfo u_lights[MAX_LIGHTS];

varying vec3 v_position_cam;
varying vec3 v_normal_cam;
varying vec4 v_color_gouraud;

void main() {

    vec4 pos_cam4 = u_model_view * vec4(a_position, 1.0);
    v_position_cam = pos_cam4.xyz;

    v_normal_cam = normalize((u_normals * vec4(a_normal, 0.0)).xyz);

    if (u_shading_mode == 0) {

        vec3 N = normalize(v_normal_cam);
        vec3 V = normalize(-v_position_cam);

        vec3 Ka = u_material.Ka / 255.0;
        vec3 Kd = u_material.Kd / 255.0;
        vec3 Ks = u_material.Ks / 255.0;
        float shin = max(1.0, u_material.shininess);

        vec3 result = vec3(0.0);

        for (int i = 0; i < MAX_LIGHTS; i++) {

            if (i >= u_n_lights) break;
            LightInfo L = u_lights[i];
            if (L.enabled == 0) continue;

            vec3 Ia = L.ambient / 255.0;
            vec3 Id = L.diffuse / 255.0;
            vec3 Is = L.specular / 255.0;

            vec3 Ldir;
            float dist = 1.0;

            if (L.type == 1) {
                Ldir = normalize(-L.direction);
            } else {
                vec3 vecToLight = L.position.xyz - v_position_cam;
                dist = length(vecToLight);
                Ldir = normalize(vecToLight);
            }

            float NdotL = max(dot(N, Ldir), 0.0);
            vec3 H = normalize(Ldir + V);
            float spec = pow(max(dot(N, H), 0.0), shin);

            float attenuation = 1.0;
            if (L.type != 1) {
                attenuation = 1.0 /
                    (L.constantAtt + L.linearAtt * dist + L.quadraticAtt * dist * dist);
            }

            float spotFactor = 1.0;
            if (L.type == 2) {
                float cosAlpha = dot(Ldir, -normalize(L.direction));
                float cosAperture = cos(L.aperture);

                if (cosAlpha <= cosAperture)
                    spotFactor = 0.0;
                else
                    spotFactor = pow(max(cosAlpha, 0.0), L.cutoff);
            }

            result += Ia * Ka;

            vec3 diffuse = Id * Kd * NdotL;
            vec3 specular = Is * Ks * spec;

            result += attenuation * spotFactor * (diffuse + specular);
        }

        v_color_gouraud = vec4(clamp(result, 0.0, 1.0), 1.0);
    }

    gl_Position = u_projection * pos_cam4;
}
