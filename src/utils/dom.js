const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * @typedef {Node | string | number | null | undefined | false} DomChild
 */

/**
 * Append nested child nodes or text values safely to a parent element.
 * @param {Element} parent
 * @param {DomChild[]} children
 */
export function appendChildren(parent, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) {
      appendChildren(parent, child);
    } else if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }
}

/**
 * Remove all child nodes from an element.
 * @param {Element} parent
 */
export function clearChildren(parent) {
  while (parent.firstChild) {
    parent.removeChild(parent.firstChild);
  }
}

/**
 * Create an HTML element safely with attributes, event listeners, and children.
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {Record<string, any> | null} [attrs]
 * @param {...DomChild} children
 * @returns {HTMLElementTagNameMap[K]}
 */
export function el(tag, attrs = null, ...children) {
  const node = document.createElement(tag);
  let pendingValue;
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'className') {
        node.className = String(value);
      } else if (key === 'style' && typeof value === 'object') {
        Object.assign(node.style, value);
      } else if (key.startsWith('on') && typeof value === 'function') {
        const eventName = key.slice(2).toLowerCase();
        node.addEventListener(eventName, value);
      } else if (key === 'value' && ('value' in node)) {
        pendingValue = String(value);
      } else if (key === 'disabled' || key === 'selected' || key === 'checked') {
        node[key] = Boolean(value);
      } else if (key === 'dataset' && typeof value === 'object') {
        for (const [dKey, dVal] of Object.entries(value)) {
          if (dVal !== undefined && dVal !== null) node.dataset[dKey] = String(dVal);
        }
      } else if (key === 'textContent') {
        node.textContent = String(value);
      } else {
        node.setAttribute(key, value === true ? '' : String(value));
      }
    }
  }
  appendChildren(node, children);
  if (pendingValue !== undefined) {
    node.value = pendingValue;
  }
  return node;
}

/**
 * Create an SVG element safely with attributes, event listeners, and children.
 * @param {string} tag
 * @param {Record<string, any> | null} [attrs]
 * @param {...DomChild} children
 * @returns {SVGElement}
 */
export function svgEl(tag, attrs = null, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'className') {
        node.setAttribute('class', String(value));
      } else if (key.startsWith('on') && typeof value === 'function') {
        const eventName = key.slice(2).toLowerCase();
        node.addEventListener(eventName, value);
      } else {
        node.setAttribute(key, String(value));
      }
    }
  }
  appendChildren(node, children);
  return node;
}
