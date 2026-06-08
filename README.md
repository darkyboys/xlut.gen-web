# XLUT.GEN (Web Edition)

A browser-based color grading and LUT generation tool built with HTML, CSS, and JavaScript.

It provides a node-like grading workflow using curves, selective color mappings, saturation control, and real-time preview with export to `.cube` LUT format.

---

## Features

### Global Adjustments

* Brightness
* Contrast
* Saturation
* Temperature (warm/cool)
* Tint (green/magenta)

---

### Curve Editor

* Red, Green, Blue curves
* Luma curve
* Master RGB curve
* Point-based curve editing
* Live preview updates

---

### Color Mapping System

Defines targeted color transformations.

Each mapping supports:

* Input color selection
* Output color definition
* Influence range control
* Opacity control
* Blend mode (soft/hard influence)
* Layer ordering (priority stack)

#### Modes

* RGB distance-based mapping
* Hue-based mapping (color wheel targeting)

---

### Rest Tint System

Applies tint to areas not affected by active mappings.

Used for:

* Background separation
* Global color balancing
* Subtle overall tone control

---

### Saturation Nodes

* Per-region saturation control
* Range-based targeting
* Soft falloff blending

---

### Global Overlay

Final layer applied over the entire image, typically used for finishing color tone adjustments.

---

### Export System

* `.cube` LUT export
* Compatible with:

  * DaVinci Resolve
  * Adobe Premiere Pro
  * Blender
  * Other LUT-supported tools

---

### Save / Load

Project persistence via `.json` export/import including:

* Curves
* Mappings
* Saturation nodes
* Overlay settings
* Global adjustments

---

### Real-Time Preview

* Canvas-based rendering
* Continuous or throttled update loop
* Immediate visual feedback during edits

---

## Project Structure

```
xlut.gen-web/
│
├── index.html        # UI layout
├── style.css         # Styling
├── app.js            # Interface logic
├── colorEngine.js    # Core grading engine
├── web.sh            # Local server script
```

---

## Running Locally

### Clone repository

```bash
git clone https://github.com/darkyboys/xlut.gen-web.git
cd xlut.gen-web
```

---

### Start local server

Using script:

```bash
bash web.sh
```

Or manually:

```bash
python -m http.server 9090
```

---

### Open in browser

```
http://localhost:9090
```

---

## web.sh

```bash
python -m http.server 9090
```

---

## Use Cases

* Video color grading
* LUT creation for post-production workflows
* Color experimentation and testing
* Educational use for color theory concepts
* Prototyping grading pipelines

---

## License

CC0 1.0 Universal (Public Domain Dedication)

You may:

* Use commercially
* Modify
* Distribute
* Integrate into other projects

No attribution required.

---

## Future Improvements

* WebGL/GPU acceleration
* Hue-vs-Hue curves
* Masking / power windows
* Node-based workflow editor
* Film emulation presets
* Advanced grading presets system