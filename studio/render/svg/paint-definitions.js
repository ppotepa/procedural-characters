export const paintRef = id => `url(#${id})`;

export function gradient(create, defs, id, type, offsets, attrs = {}) {
  const node = create(type, {id, ...attrs});
  const stops = offsets.map(offset => create("stop", {offset: offset + "%"}));
  node.append(...stops);
  defs.append(node);
  return {
    fill: paintRef(id),
    set(values) {
      for (const [i, [color, opacity = 1]] of values.entries()) {
        stops[i].setAttribute("stop-color", color);
        stops[i].setAttribute("stop-opacity", opacity);
      }
    },
    axis(x1, y1, x2, y2, unit = "%") {
      node.setAttribute("x1", x1 + unit);
      node.setAttribute("y1", y1 + unit);
      node.setAttribute("x2", x2 + unit);
      node.setAttribute("y2", y2 + unit);
    },
    focus(x, y) {
      node.setAttribute("fx", x + "%");
      node.setAttribute("fy", y + "%");
    },
    ellipse(x, y, angle, rx, ry) {
      node.setAttribute("gradientTransform", `translate(${x} ${y}) rotate(${angle}) scale(${rx} ${ry})`);
    },
  };
}

export function withPaint(nodes, fill) {
  const originals = nodes.map(node => [node, node.getAttribute("fill")]);
  return enabled => {
    for (const [node, original] of originals) {
      const color = enabled ? fill : original;
      if (color == null) node.removeAttribute("fill");
      else node.setAttribute("fill", color);
    }
  };
}
