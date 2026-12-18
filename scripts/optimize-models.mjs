import fs from 'node:fs/promises';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  dedup,
  draco,
  prune,
  simplify,
  textureCompress,
  weld,
} from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'models');

const CHARACTERS = [
  {
    id: 'santa',
    name: 'Santa Claus',
    input: path.join(ROOT, 'raw-assets', 'santa', 'base_basic_pbr.glb'),
    output: path.join(OUT_DIR, 'santa.glb'),
    publicUrl: '/models/santa.glb',
    targetHeight: 1.85,
  },
  {
    id: 'oso-polar',
    name: 'Oso Polar (Bimbo)',
    input: path.join(ROOT, 'raw-assets', 'oso-polar', 'base_basic_pbr.glb'),
    output: path.join(OUT_DIR, 'oso-polar.glb'),
    publicUrl: '/models/oso-polar.glb',
    targetHeight: 1.75,
  },
  {
    id: 'reno',
    name: 'Reno (Rodolfo)',
    input: path.join(ROOT, 'raw-assets', 'reno', 'base_basic_pbr.glb'),
    output: path.join(OUT_DIR, 'reno.glb'),
    publicUrl: '/models/reno.glb',
    targetHeight: 1.55,
  },
  {
    id: 'duende',
    name: 'Duende Postal',
    input: path.join(ROOT, 'raw-assets', 'duende', 'base_basic_pbr.glb'),
    output: path.join(OUT_DIR, 'duende.glb'),
    publicUrl: '/models/duende.glb',
    targetHeight: 1.5,
    excludeAnimations: ['human_000010'],
    explicitRoles: {
      idle: 'human_000073',
      celebrate: 'human_000066',
    },
  },
];

function getAnimationStats(doc) {
  return doc
    .getRoot()
    .listAnimations()
    .map((anim, index) => {
      let minT = Infinity;
      let maxT = 0;
      for (const sampler of anim.listSamplers()) {
        const input = sampler.getInput();
        if (!input) continue;
        const arr = input.getArray();
        if (arr && arr.length > 0) {
          minT = Math.min(minT, arr[0]);
          maxT = Math.max(maxT, arr[arr.length - 1]);
        }
      }
      const duration = Number.isFinite(minT) ? Number((maxT - minT).toFixed(2)) : 0;
      return {
        index,
        name: anim.getName() || `clip_${index}`,
        channels: anim.listChannels().length,
        durationSeconds: duration,
      };
    });
}

function getTriangleCount(doc) {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      if (idx) {
        tris += idx.getCount() / 3;
      } else {
        const pos = prim.getAttribute('POSITION');
        if (pos) tris += pos.getCount() / 3;
      }
    }
  }
  return Math.round(tris);
}

function assignRoles(animations, explicitRoles) {
  if (explicitRoles) {
    const byName = Object.entries(explicitRoles);
    return animations.map((anim) => {
      const found = byName.find(([, clip]) => clip === anim.name);
      return {
        ...anim,
        suggestedRole: found ? found[0] : 'extra',
      };
    });
  }
  const roles = ['idle', 'interact', 'celebrate'];
  return animations.map((anim, i) => ({
    ...anim,
    suggestedRole: roles[i] ?? `extra_${i}`,
  }));
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await MeshoptSimplifier.ready;

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
    });

  const manifestCharacters = [];

  for (const char of CHARACTERS) {
    const rawStat = await fs.stat(char.input);
    const doc = await io.read(char.input);

    if (Array.isArray(char.excludeAnimations) && char.excludeAnimations.length > 0) {
      for (const anim of doc.getRoot().listAnimations()) {
        if (char.excludeAnimations.includes(anim.getName())) {
          anim.dispose();
        }
      }
    }

    const trisBefore = getTriangleCount(doc);
    const meshesCount = doc.getRoot().listMeshes().length;
    const skinsCount = doc.getRoot().listSkins().length;
    const texturesBefore = doc
      .getRoot()
      .listTextures()
      .map((t) => ({ name: t.getName(), mime: t.getMimeType(), size: t.getSize() }));

    await doc.transform(
      dedup(),
      weld({ tolerance: 0.0001 }),
      simplify({
        simplifier: MeshoptSimplifier,
        ratio: 0.16,
        error: 0.002,
      }),
      textureCompress({
        encoder: sharp,
        targetFormat: 'webp',
        resize: [1024, 1024],
        quality: 82,
      }),
      prune({ keepLeaves: true }),
      draco({
        method: 'edgebreaker',
        encodeSpeed: 5,
        decodeSpeed: 5,
        quantizePosition: 14,
        quantizeNormal: 10,
        quantizeTexcoord: 12,
      })
    );

    await io.write(char.output, doc);

    const verifyDoc = await io.read(char.output);
    const afterAnims = assignRoles(getAnimationStats(verifyDoc), char.explicitRoles);
    const trisAfter = getTriangleCount(verifyDoc);
    const skinsAfter = verifyDoc.getRoot().listSkins().length;
    const optStat = await fs.stat(char.output);

    const expectedClips = char.explicitRoles
      ? Object.keys(char.explicitRoles).length
      : 3;
    if (afterAnims.length !== expectedClips) {
      throw new Error(
        `[${char.id}] Se esperaban ${expectedClips} animaciones tras optimizar, pero hay ${afterAnims.length}`
      );
    }
    if (skinsAfter < 1) {
      throw new Error(`[${char.id}] Se perdió el skinning durante la optimización`);
    }

    const originalMB = Number((rawStat.size / (1024 * 1024)).toFixed(2));
    const optimizedMB = Number((optStat.size / (1024 * 1024)).toFixed(2));
    const reductionPct = Number(((1 - optStat.size / rawStat.size) * 100).toFixed(1));

    if (optimizedMB >= 5) {
      throw new Error(`[${char.id}] Pesa ${optimizedMB} MB (>= 5 MB). Ajusta ratio/compresión.`);
    }

    console.log(
      `[${char.id}] ${originalMB} MB -> ${optimizedMB} MB (-${reductionPct}%) | tris=${trisBefore}->${trisAfter}, skins=${skinsAfter}, anims=${afterAnims.map((a) => `${a.name}(${a.durationSeconds}s)`).join(', ')}`
    );

    manifestCharacters.push({
      id: char.id,
      name: char.name,
      file: char.publicUrl,
      sourceFile: path.relative(ROOT, char.input).replace(/\\/g, '/'),
      targetHeight: char.targetHeight,
      originalBytes: rawStat.size,
      originalMB,
      optimizedBytes: optStat.size,
      optimizedMB,
      reductionPct,
      trianglesBefore: trisBefore,
      trianglesAfter: trisAfter,
      meshes: meshesCount,
      skins: skinsAfter,
      texturesBefore,
      animations: afterAnims,
      roles: char.explicitRoles ?? {
        idle: afterAnims[0].name,
        interact: afterAnims[1].name,
        celebrate: afterAnims[2].name,
      },
    });
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    pipeline: 'gltf-transform (dedup + weld + meshopt simplify + webp<=1024 + prune + draco)',
    totalCharacters: manifestCharacters.length,
    totalAnimations: manifestCharacters.reduce((acc, c) => acc + c.animations.length, 0),
    characters: manifestCharacters,
  };

  await fs.writeFile(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf-8'
  );
  console.log('Manifest guardado en public/models/manifest.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
