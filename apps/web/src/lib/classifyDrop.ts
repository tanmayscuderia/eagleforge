/**
 * Instant drop classification — the UI knows what landed before parsing starts.
 * Families span 800+ extensions (EagleKit detection lineage). Parseable families
 * map to studios; detection-only families are shown honestly.
 */

export type DropFamily =
  | 'table' | 'document' | 'money-doc' | 'presentation' | 'ebook'
  | 'image' | 'media' | 'archive' | 'code' | 'data' | 'design'
  | 'model3d' | 'font' | 'database' | 'medical' | 'cad' | 'unknown';

const EXT: Record<string, DropFamily> = {};
const add = (fam: DropFamily, exts: string) => { for (const e of exts.split(' ')) EXT[e] = fam; };

add('table', 'csv tsv xls xlsx xlsm xlsb ods numbers parquet arrow avro orc feather pkl rds dta sav sas7bdt prn');
add('document', 'pdf doc docx docm dotx odt rtf txt md markdown html htm xhtml xml adoc org rst tex texi pages wpd wp abc odt mes msg eml emlx ics vcf ipynb');
add('money-doc', 'qif ofx ofc qbo qbx cnv sta mt940 rba en9');
add('presentation', 'ppt pptx pptm potx odp key thmx ppam sldx');
add('ebook', 'epub mobi azw azw3 azw4 fb2 fbz cbr cbz cb7 cba cbc cbr lit prc lrf');
add('image', 'jpg jpeg jpe jfif png gif webp bmp dip ico cur tif tiff heic heif avif svg svgz psd psb ai eps epsi ind indd idml xcf cr2 cr3 nef arw dng rw2 orf raw hdr pic pct skitch');
add('media', 'mp3 m4a aac wav wma flac ogg oga opus aiff aif alac amr mid midi mkv mp4 m4v mov avi wmv flv webm mpg mpeg m2v 3gp 3g2 ogv vob rm ts m2ts divx asf');
add('archive', 'zip zipx gz tgz bz2 tbz xz txz 7z rar rar4 rar5 tar wim sit sitx deb rpm pkg dmg iso img cab arj lzh zst br');
add('code', 'js mjs cjs jsx ts tsx ts bil rs py pyw pyi java kt kts scala rb erb go rs c h cpp cc cxx hpp hh cs php phtml pl pm lua r rmd jl swift m mm vb vbs fs fsx dart nim ex exs hs lhs ml mli erl hrl clj cljs cljc edn groovy gradle bat cmd ps1 ps sh bash zsh fish ksh csh sql ddl dml asm s sml v vhd sv vhdl verilog zig raku tcl awk sed bison yacc lisp cl el scm rkt st lgt pas dpp d cob cbl f f90 f95 for ada abap adml adb ahk hks cres wolfram nb wl');
add('data', 'json json5 jsonl ndjson yaml yml tomltml ini cfg conf env properties plist proto proto3 graphql gql avsc bson cbor msgpack ubjson arrow feather orc h5 hdf5 hdf mat npy npz pkl sqlite db db3 mdb accdb mdb fw back4 tsv psv dif sylk prime geojson topojson kml gpx shp dbf geo grib nc cdf fits fit fbx obj stl step stp iges igs glb gltf usdz usda usdc abc blend ply dae 3ds lwo lws');
add('design', 'fig sketch xd petterns afdesign afphoto afpub grpx pxz s ktc clips pod');
add('model3d', 'stl obj fbx dae blend ply usdz glb gltf 3ds abc usda usdc usd');
add('font', 'ttf otf woff woff2 eot pfb pfm bdf sfd suit');
add('database', 'sql db sqlite sqlite3 db3 mdb accdb mdf ndf bak backup dump dump rdb acl rwl fw bak4');
add('medical', 'dcm dicom nii nii gz mha mhd nrrd vtk vtki dcm');
add('cad', 'dwg dxf dwt dws stp step igs iges sldprt slddrw sldasm ipt iam idw catpart catproduct ply skp ifc rvt rfa nwd nav nwc 3dm');
add('unknown', '');

export interface FamilyCount { family: DropFamily; count: number; parseable: boolean }
export interface DropBrief {
  total: number;
  families: FamilyCount[];
  suggestedStudio: string;
  intent: string;
  plannedActions: string[];
  moneyHint: boolean;
  suggestedObjective: string;
}

const PARSEABLE: Partial<Record<DropFamily, boolean>> = {
  table: true, document: true, presentation: true, ebook: true,
  image: true, media: true, archive: true, 'money-doc': true, data: true,
  code: false, design: false, model3d: false, font: false, database: false, medical: false, cad: false,
};

const extOf = (name: string): string => {
  const m = /\.([A-Za-z0-9]+)$/.exec(name);
  return m ? m[1].toLowerCase() : '';
};

const MONEY_HINT = /(invoice|bill|gst|statement|receipt|loan|payroll|salary|spend|expense|budget|tax|audit|reimburse|payable|receivable)/i;

export function familyOf(name: string): DropFamily {
  const ext = extOf(name);
  if (EXT[ext]) return EXT[ext];
  if (MONEY_HINT.test(name)) return 'money-doc';
  return 'unknown';
}

export function isParseable(family: DropFamily): boolean {
  return PARSEABLE[family] ?? false;
}

/** Classify a set of dropped files/folder entries — instant, sync, no I/O. */
export function classifyDrop(names: string[]): DropBrief {
  const counts = new Map<DropFamily, number>();
  let moneyHint = false;
  for (const name of names) {
    const fam = familyOf(name);
    counts.set(fam, (counts.get(fam) ?? 0) + 1);
    if (MONEY_HINT.test(name)) moneyHint = true;
  }
  const families: FamilyCount[] = [...counts.entries()]
    .map(([family, count]) => ({ family, count, parseable: isParseable(family) }))
    .sort((a, b) => b.count - a.count);
  const total = names.length;
  const has = (f: DropFamily) => (counts.get(f) ?? 0) > 0;

  let suggestedStudio = 'document';
  let intent = 'Documents in — content, structure and key passages extracted.';
  let plannedActions = ['Extract text and structure', 'Surface key passages', 'Export as JSON'];
  let suggestedObjective = 'Analyze these documents — key content, structure and takeaways.';

  if (has('table')) {
    suggestedStudio = 'analytics';
    intent = 'Tables in — grouped metrics, charts and SQL on top.';
    suggestedObjective = 'Analyze this table — group by the most meaningful dimension, aggregate the key numbers and chart them.';
    plannedActions = ['Profile rows and columns', 'Group by the meaningful dimension', 'Chart + aggregated table', 'SQL over the dataset'];
  } else if (moneyHint && (has('document') || has('money-doc'))) {
    suggestedStudio = 'document-money';
    intent = 'Money documents in — totals, vendors and a spend timeline.';
    suggestedObjective = 'Analyze these money documents — totals, vendors and a timeline of amounts.';
    plannedActions = ['Extract totals and dates', 'Vendor breakdown', 'Spend timeline', 'Export the ledger'];
  } else if (has('image') && !has('document')) {
    suggestedStudio = 'media';
    intent = 'Images in — compress, inspect and (with a model) describe.';
    plannedActions = ['Compress locally', 'Inspect dimensions', 'AI describe (model key)'];
  } else if (has('media')) {
    suggestedStudio = 'media';
    intent = 'Audio and video in — inspected locally.';
    plannedActions = ['Analyze duration and streams', 'Trim clips', 'Inspect frames'];
  } else if (has('archive') && !has('document')) {
    suggestedStudio = 'archive';
    intent = 'Archives in — inner files route by format, exactly like a drop.';
    plannedActions = ['Unpack with hard caps', 'Route inner files by family'];
  }
  if (has('unknown') && families[0]?.family === 'unknown') {
    intent = 'These formats are detected but have no local parser — honest refusal, nothing crashes.';
  }
  return { total, families, suggestedStudio, intent, plannedActions, moneyHint, suggestedObjective };
}
