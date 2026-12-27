import { defaultPreset } from "../src/styles.ts";
import { looks, schemes } from "../src/visual.ts";
export const help = `Usage: sketchuml input.puml --output file.png [options]
  --list-elements  List addressable text labels without exporting
  --overrides FILE  Apply versioned per-label text color and size overrides
  --check          Validate source, layout and scene without exporting
  --strict         Fail on diagram warnings before exporting
  --force, -f      Replace existing output and config files
  --output, -o PATH    Write a .png, .svg or .excalidraw file (or - for stdout)
  --format NAME    png, svg or excalidraw (required with --output -)
  --max-width PX   Cap exported PNG width (1 to 12000)
  --max-height PX  Cap exported PNG height (1 to 12000)
  --source TEXT    Render inline PlantUML instead of a file
                   Read stdin using positional - (sketchuml - -o diagram.svg)
  --preset ID      Drawing style (default: ${defaultPreset.id})
  --visual NAME    ${Object.keys(looks).join(", ")}
  --scheme NAME    ${schemes.join(", ")}
  --classic        Use the original monochrome layout
  --uniform        Disable role colors
  --flat-text      Disable typographic hierarchy
  --palette FILE   JSON role colors as [fill, stroke] pairs
  --spacing MODE   compact, normal or wide
  --routing MODE   auto or polyline
  --padding PX     Outer margin from 0 to 128
  --scale 1|2|3    PNG scale (default: 2)
  --paper-ink      Dark role fills with readable ink on transparent white-page exports
  --transparent    Omit the canvas background
  --json           Print a single JSON result or error to stdout
  --list-presets   Print available preset IDs
  --config FILE    Load {preset, style, scale, transparent} JSON
  --print-config   Resolve settings without rendering (no source/output needed)
  --save-config FILE  Save resolved settings after a successful render
  --list-options   Discover all supported values (use --json for agents)
  --theme NAME     light or dark
  --drawing NAME   Architect, Artist or Cartoonist
  --font NAME      Excalifont, Nunito, "Lilita One", "Comic Shanns"
  --font-size N    Supported size from --list-options
  --fill NAME      solid, hachure, cross-hatch or zigzag
  --stroke-width N  Supported width from --list-options
  --stroke-style NAME  solid, dashed or dotted
  --edges NAME     sharp or round
  --stroke-color COLOR / --background-color COLOR / --canvas-color COLOR
                   Excalidraw palette colors from --list-options
  --opacity N      Integer 0..100
  --color-mode MODE  roles or uniform
  --hierarchy MODE  on or off
  --background MODE  opaque or transparent (also overrides config)
  --role-fill ROLE=FILL / --role-edges ROLE=EDGES  Repeat per role
  --version, -v    Print the installed version
  --help, -h       Show this help

Examples:
  sketchuml diagram.puml -o diagram.svg --json
  sketchuml - --check --json

Precedence: preset defaults < config style < visual < explicit style flags.
Scheme uses the final theme; role overrides apply last. Paths use current directory.
Example: --preset artist-light --visual mixed --scheme ocean --font Nunito
         --role-fill storage=cross-hatch --role-edges service=round
Config style accepts every DiagramStyle field, including both role palettes.`;
