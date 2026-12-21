const sanitizeHtml = require('sanitize-html');

const opts = {
  allowedTags: ['h1','h2','h3','h4','p','br','strong','b','em','i','u','s','strike',
    'ul','ol','li','a','img','blockquote','code','pre','span','div','hr',
    'table','thead','tbody','tr','th','td','sub','sup','figure','figcaption'],
  allowedAttributes: {
    'a': ['href','title','target','rel'],
    'img': ['src','alt','title','width','height'],
    'span': ['style'],
    'div': ['style'],
    'p': ['style'],
    'td': ['colspan','rowspan','style'],
    'th': ['colspan','rowspan','style'],
    '*': ['style']
  },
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
  allowedSchemesByTag: { img: ['http','https','data'] }
};

module.exports = function sanitize(s){ return sanitizeHtml(String(s || ''), opts); };
