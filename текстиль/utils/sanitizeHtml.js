const sanitizeHtml = require('sanitize-html');

// Классы, которые генерирует Quill 2.0 для форматов (align, indent, size, direction, code-block)
const QL_CLASSES = [
  'ql-align-center', 'ql-align-right', 'ql-align-justify',
  'ql-indent-1', 'ql-indent-2', 'ql-indent-3', 'ql-indent-4',
  'ql-indent-5', 'ql-indent-6', 'ql-indent-7', 'ql-indent-8',
  'ql-size-small', 'ql-size-large', 'ql-size-huge',
  'ql-direction-rtl',
  'ql-syntax'
];

const opts = {
  allowedTags: ['h1','h2','h3','h4','p','br','strong','b','em','i','u','s','strike',
    'ul','ol','li','a','img','blockquote','code','pre','span','div','hr',
    'table','thead','tbody','tr','th','td','sub','sup','figure','figcaption'],
  allowedAttributes: {
    'a': ['href','title','target','rel'],
    'img': ['src','alt','title','width','height','style'],
    'span': ['style','class'],
    'div': ['style','class'],
    'p': ['style','class'],
    'pre': ['class'],
    'code': ['class'],
    'td': ['colspan','rowspan','style'],
    'th': ['colspan','rowspan','style'],
    '*': ['style','class']
  },
  allowedClasses: { '*': QL_CLASSES },
  allowedStyles: {
    '*': {
      'color': [/^#[0-9a-fA-F]{3,8}$/, /^rgba?\([\d\s,.%]+\)$/],
      'background-color': [/^#[0-9a-fA-F]{3,8}$/, /^rgba?\([\d\s,.%]+\)$/],
      'text-align': [/^(left|center|right|justify)$/],
      'font-size': [/^\d+(\.\d+)?(px|em|rem|%|pt)$/],
      'font-weight': [/^(normal|bold|\d{3})$/],
      'text-decoration': [/^(underline|line-through|none)$/],
      'width': [/^\d+(\.\d+)?(px|%|em)?$/],
      'height': [/^\d+(\.\d+)?(px|%|em)?$/],
      'border': [/^[\w\s#(),.\-]+$/],
      'margin': [/^[\w\s#(),.%\-]+$/],
      'padding': [/^[\w\s#(),.%\-]+$/],
      'line-height': [/^[\d.]+(px|em|%)?$/]
    }
  },
  allowedSchemes: ['http','https','mailto','tel'],
  allowedSchemesByTag: { img: ['http','https','data'] },
  // Разрешаем data: только для безопасных растровых MIME. SVG/HTML отсекаем.
  exclusiveFilter: (frame) => {
    if (frame.tag === 'img' && /^data:/i.test(frame.attribs.src || '')) {
      return !/^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(frame.attribs.src);
    }
    return false;
  }
};

module.exports = function sanitize(s){ return sanitizeHtml(String(s || ''), opts); };
