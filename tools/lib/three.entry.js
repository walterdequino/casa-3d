// Vendored three.js bundle for Casa 3D: the core namespace plus the addons the viewer uses, exposed as window.THREE.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { LightProbeGridWebGL } from 'three/addons/lighting/LightProbeGridWebGL.js';

window.THREE = Object.assign({}, THREE, { OrbitControls, HDRLoader, LightProbeGridWebGL });
