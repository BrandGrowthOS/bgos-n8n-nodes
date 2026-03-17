const { src, dest, parallel } = require('gulp');

function buildPngIcons() {
  return src('icons/bgos.png')
    .pipe(dest('dist/icons/'))
    .pipe(dest('dist/nodes/Bgos/'))
    .pipe(dest('dist/nodes/BgosTrigger/'))
    .pipe(dest('dist/nodes/BGOSAction/'));
}

function buildSvgIcons() {
  return src('icons/bgos.svg')
    .pipe(dest('dist/icons/'))
    .pipe(dest('dist/nodes/Bgos/'))
    .pipe(dest('dist/nodes/BgosTrigger/'))
    .pipe(dest('dist/nodes/BGOSAction/'))
    .pipe(dest('dist/credentials/'));
}

function buildCodex() {
  return src('nodes/**/*.node.json')
    .pipe(dest('dist/nodes/'));
}

exports['build:icons'] = parallel(buildPngIcons, buildSvgIcons, buildCodex);
