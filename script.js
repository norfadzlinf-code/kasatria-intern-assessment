import * as THREE from 'three';
import TWEEN from 'three/addons/libs/tween.module.js';
import { TrackballControls } from 'three/addons/controls/TrackballControls.js';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';

// GOOGLE LOGIN 
window.handleCredentialResponse = async (response) => {
    document.getElementById('login-overlay').style.display = 'none';
    
    const realData = await fetchSheetData();
    
    if (realData) {
        init(realData); 
        animate();
    }
};

window.onload = function () {
    google.accounts.id.initialize({
        client_id: "873994469281-15sjioj95lsgjub53ucrrpf3l73i513a.apps.googleusercontent.com",
        callback: window.handleCredentialResponse
    });
    google.accounts.id.renderButton(
        document.getElementById("buttonDiv"),
        { theme: "outline", size: "large" }
    );
};

async function fetchSheetData() {
    const spreadsheetId = '1uURRGBew9estctbWlJOCFDAq08Pa_OwK6iSytO0ASQw';
    const range = 'Sheet1!A2:F'; 
    const apiKey = 'AIzaSyAA3cko94E7FYDgIJK4pKrylqOpC39lEi8'; 

    try {
        const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?key=${apiKey}`);
        const data = await response.json();
        
        return data.values.map(row => ({
            name: row[0],
            photo: row[1],
            age: row[2],
            country: row[3],
            interest: row[4],
            worth: parseFloat(row[5].replace(/[$,]/g, '')) 
        }));
    } catch (error) {
        console.error("Error fetching sheet:", error);
        alert("Failed to fetch data. Check your API Key!");
    }
}

let camera, scene, renderer, controls;
const objects = [];
const targets = { table: [], sphere: [], helix: [], grid: [] };

function init(data) {
    camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1, 10000);
    camera.position.z = 3000;
    scene = new THREE.Scene();

        data.forEach((item, i) => {
        const element = document.createElement('div');
        element.className = 'element';
        
        if (item.worth < 100000) {
            element.style.backgroundColor = 'rgba(239, 48, 34, 0.5)'; // Red 
        } else if (item.worth > 200000) {
            element.style.backgroundColor = 'rgba(58, 164, 72, 0.5)'; // Green 
        } else {
            element.style.backgroundColor = 'rgba(255, 165, 0, 0.5)'; // Orange
        }

        const country = document.createElement('div');
        country.className = 'country-label';
        country.textContent = item.country;
        element.appendChild(country);

        const age = document.createElement('div');
        age.className = 'number';
        age.textContent = item.age;
        element.appendChild(age);

        const img = document.createElement('img');
        img.src = item.photo; 
        img.style.width = '70px'; 
        img.style.height = '70px';
        img.style.borderRadius = '4px';
        element.appendChild(img);

        const name = document.createElement('div');
        name.className = 'name-label';
        name.textContent = item.name;
        element.appendChild(name);

        const interest = document.createElement('div');
        interest.className = 'interest-label';
        interest.textContent = item.interest;
        element.appendChild(interest);

        const objectCSS = new CSS3DObject(element);
        objectCSS.position.x = Math.random() * 4000 - 2000;
        objectCSS.position.y = Math.random() * 4000 - 2000;
        objectCSS.position.z = Math.random() * 4000 - 2000;
        scene.add(objectCSS);
        objects.push(objectCSS);
      
        // TABLE  
        const objectTable = new THREE.Object3D();
        objectTable.position.x = ((i % 20) * 160) - 1500;
        objectTable.position.y = -(Math.floor(i / 20) * 200) + 800;
        targets.table.push(objectTable);
    });

    // SPHERE
    const vector = new THREE.Vector3();
    
    for (let i = 0, l = objects.length; i < l; i++) {
        const phi = Math.acos(-1 + (2 * i) / l);
        const theta = Math.sqrt(l * Math.PI) * phi;
        const object = new THREE.Object3D();
        object.position.setFromSphericalCoords(800, phi, theta);
        vector.copy(object.position).multiplyScalar(2);
        object.lookAt(vector);
        targets.sphere.push(object);
    }

    // DOUBLE HELIX 
    const helixRadius = 900;
    const helixSeparation = 120; 
    
    for (let i = 0; i < objects.length; i++) {
    
        const object = new THREE.Object3D();
    
        const strand = i % 2;             
        const index = Math.floor(i / 2); 
    
        const theta = index * 0.35 + (strand * Math.PI);
        const y = -(index * helixSeparation) + 600;
    
        object.position.x = helixRadius * Math.cos(theta);
        object.position.z = helixRadius * Math.sin(theta);
        object.position.y = y;
    
        vector.set(
            object.position.x * 2,
            object.position.y,
            object.position.z * 2
        );
    
        object.lookAt(vector);
    
        targets.helix.push(object);
    }

    // GRID
    for (let i = 0; i < objects.length; i++) {
        const object = new THREE.Object3D();
        object.position.x = ((i % 5) * 400) - 800;
        object.position.y = (-(Math.floor(i / 5) % 4) * 400) + 600;
        object.position.z = (Math.floor(i / 20)) * 800 - 2000;
        targets.grid.push(object);
    }

    renderer = new CSS3DRenderer();
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.getElementById('container').appendChild(renderer.domElement);

    controls = new TrackballControls(camera, renderer.domElement);
    controls.addEventListener('change', render);

    document.getElementById('table').addEventListener('click', () => transform(targets.table, 2000));
    document.getElementById('sphere').addEventListener('click', () => transform(targets.sphere, 2000));
    document.getElementById('helix').addEventListener('click', () => transform(targets.helix, 2000));
    document.getElementById('grid').addEventListener('click', () => transform(targets.grid, 2000));

    transform(targets.table, 2000);
    window.addEventListener('resize', onWindowResize);
}

function transform(targets, duration) {
    TWEEN.removeAll();
    for (let i = 0; i < objects.length; i++) {
        const object = objects[i];
        const target = targets[i];
        new TWEEN.Tween(object.position)
            .to({ x: target.position.x, y: target.position.y, z: target.position.z }, Math.random() * duration + duration)
            .easing(TWEEN.Easing.Exponential.InOut).start();
        new TWEEN.Tween(object.rotation)
            .to({ x: target.rotation.x, y: target.rotation.y, z: target.rotation.z }, Math.random() * duration + duration)
            .easing(TWEEN.Easing.Exponential.InOut).start();
    }
    new TWEEN.Tween(this).to({}, duration * 2).onUpdate(render).start();
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    render();
}

function animate() {
    requestAnimationFrame(animate);
    TWEEN.update();
    controls.update();
}

function render() {
    renderer.render(scene, camera);
}