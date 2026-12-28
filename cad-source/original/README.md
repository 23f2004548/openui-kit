# Original interactive cutaways

The 16 models in assemblies.cjs are original parametric JSCAD designs in millimetres. They use the repository licence. Visual references informed the arrangement and proportions. No third-party meshes are used in these studies. These are illustrative dimensions, not specifications for production, repair, or safety analysis.

Run in this directory using Node 24

    npm install @jscad/modeling@2.13.0 three@0.180.0 esbuild
    node assemblies.cjs
    node pages.cjs

Open the generated HTML in a WebGL 2 browser. Select a group to isolate it. Use the separation slider or press Assemble. The renderer applies a studio finish to each material group. The STL files in the downloadable package use common assembly coordinates and have no material data. A group may contain multiple overlapping bodies. Validate and union them before any downstream fabrication work.

## Visual references

- [Meridian / automatic](https://www.grand-seiko.com/dk-da/collections/movement/mechanical)
- [Astra / ion drive](https://ntrs.nasa.gov/api/citations/20210024276/downloads/NEXT-C_FactSheet_11_1_21_rev4%20%281%29.pdf#page=1)
- [Q16 / pressure probe](https://www.kistler.com/US/en/cp/cavity-pressure-sensors-6167a/P0000422)
- [M90 / induction motor](https://static.weg.net/medias/downloadcenter/hd6/hf1/WEG-WMO-win-50116354-brochure-english-web.pdf#page=3)
- [Folio / twin hinge](https://www.ifixit.com/News/16189/about-our-galaxy-fold-teardown)
- [Fort / mechanical vault](https://www.sargentandgreenleaf.com/en/products/all-products/model-6730--6731--6741)
- [Eight / arcade stick](https://mayflash.com/product/showproduct.php?id=1)
- [Flux / blanket module](https://www.iter.org/machine/blanket)
- [Atlas / bass driver](https://eminence.com/blogs/blog/how-speakers-are-built)
- [Prism / cube splitter](https://www.thorlabs.com/catalogpages/236.pdf#page=1)
- [Vortex / dust collector](https://archive.epa.gov/region6/6pd/rcra_c/pd-o/web/pdf/a4a-apc-equipment.pdf#page=13)
- [Volute / water pump](https://www.ksb.com/en-global/centrifugal-pump-lexicon/article/volute-casing-pump-1117514)
- [Cine / prime 50](https://lenspire.zeiss.com/photo/app/uploads/2018/04/ZEISS_LENSPIRE_4_ENGLISH.pdf#page=48)
- [Reserve / field power](https://manuals.ecoflow.com/us/product/river-2-portable-power-station?lang=en_US)
- [Slate / camera phone](https://www.ifixit.com/Device/iPhone_15_Pro)
- [Pearl / wireless monitor](https://www.ifixit.com/Teardown/AirPods%2BPro%2BTeardown/127551)
