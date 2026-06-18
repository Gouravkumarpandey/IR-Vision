// Gradient swatches generated as CSS linear-gradients matching CV colormaps
const SWATCHES = {
  turbo:   'linear-gradient(90deg, #30123b, #4454c4, #1f9bca, #1dc8a3, #7bda35, #f9c930, #f05b12, #7a0403)',
  inferno: 'linear-gradient(90deg, #000004, #1b0c41, #4a0c6b, #781c6d, #a52c60, #cf4446, #ed6925, #fb9b06, #f7d13d, #fcffa4)',
  plasma:  'linear-gradient(90deg, #0d0887, #5302a3, #8b0aa5, #b83289, #db5c68, #f48849, #febd2a, #f0f921)',
  hot:     'linear-gradient(90deg, #000, #800, #f00, #ff8000, #ff0, #fff)',
  viridis: 'linear-gradient(90deg, #440154, #31688e, #35b779, #fde725)',
  jet:     'linear-gradient(90deg, #00007f, #0000ff, #007fff, #00ffff, #7fff7f, #ffff00, #ff7f00, #ff0000, #7f0000)',
  ocean:   'linear-gradient(90deg, #000820, #00264d, #005080, #007fbf, #00b3d9, #80ddf0)',
  cool:    'linear-gradient(90deg, #00ffff, #7f7fff, #ff00ff)',
  rainbow: 'linear-gradient(90deg, #ff0000, #ff7f00, #ffff00, #00ff00, #0000ff, #8b00ff)',
  bone:    'linear-gradient(90deg, #000, #3d3d52, #7a7aa5, #b0b0cc, #e8e8f2, #fff)',
  ndvi:    'linear-gradient(90deg, #501e0a, #b47040, #b4c064, #4ab040, #1a7020)',
};

export default function PaletteSelector({ selected, onChange, palettes = [] }) {
  return (
    <div className="palette-grid">
      {palettes.map((p) => (
        <div
          key={p.id}
          className={`palette-item ${selected === p.id ? 'selected' : ''}`}
          onClick={() => onChange(p.id)}
          title={p.description}
          role="button"
          aria-label={`Select ${p.name} palette`}
        >
          <div
            className="palette-swatch"
            style={{ background: SWATCHES[p.id] || 'linear-gradient(90deg, #333, #999)' }}
          />
          <div className="palette-name">{p.name}</div>
        </div>
      ))}
    </div>
  );
}
