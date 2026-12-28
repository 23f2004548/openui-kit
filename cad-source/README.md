# CAD studies

The geometry assets are separately licensed. The repository's general license does not replace the licenses below. Each study includes transformed source geometry. Poses, grouping, finishes, and separation paths are artistic interpretations. No endorsement is implied.

- [Yampad · case and plate](https://github.com/mattdibi/yampad) · [MIT](yampad.txt)
- [Studio Mic · preamp](https://github.com/Spirit532/studio_mic) · [MIT](studio_mic.txt)
- [DIY turntable](https://github.com/DanielJutz/diy-turntable) · [GPL-3.0](diy-turntable.txt)
- [Fab Lab · grinder V2](https://github.com/satshas/Coffee-Grinder) · [CERN-OHL-W-2.0](Coffee-Grinder.txt)
- [GameTiger · PCB](https://github.com/codetiger/GameTiger) · [MIT](GameTiger.txt)
- [BIRDS-X · 2U chassis](https://github.com/BIRDSOpenSource/BIRDSX-CAD) · [MIT](BIRDSX-CAD.txt)
- [Ploopy · Rev A](https://github.com/ploopyco/headphones) · [CERN-OHL-S-2.0](headphones.txt)
- [Framework 13 · exterior](https://github.com/FrameworkComputer/Framework-Laptop-13) · [CC BY 4.0](Framework-Laptop-13.txt)
- [1×1 brick · study](https://commons.wikimedia.org/wiki/File:Lego_brick.stl) · [CC0 1.0](brick.txt)

## Rebuilding the studies

In an empty folder, copy this directory's contents to work/. Use Node 24. Run the following from its parent directory.

```sh
npm install --prefix work/three-kit occt-import-js@0.0.23 three@0.180.0 esbuild
node work/unpack.cjs
node work/import.cjs studio_mic BIRDSX-CAD yampad Coffee-Grinder Framework-Laptop-13 GameTiger headphones diy-turntable
node work/pack.cjs
node work/pages.cjs
```

The original geometry is supplied as gzip-compressed STEP files and one STL. The generated studies are self-contained HTML. The source notices identify the modifications, their date and license. The conversion and rendering scripts supplied here may be used and distributed under the corresponding study's terms for each study. The dependencies retain their own licenses. The electronics studies cover only the boards, the keypad only its case and plate, the satellite only the frame, and the Framework assembly its exterior. The brick arrangement repeats one public domain mesh.
