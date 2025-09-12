/*! For license information please see tracking.js.LICENSE.txt */
!(function (t, r) {
  (t.tracking = t.tracking || {}),
    (tracking.inherits = function (t, r) {
      function e() {}
      (e.prototype = r.prototype),
        (t.superClass_ = r.prototype),
        (t.prototype = new e()),
        (t.prototype.constructor = t),
        (t.base = function (t, e) {
          const n = Array.prototype.slice.call(arguments, 2);
          return r.prototype[e].apply(t, n);
        });
    }),
    (tracking.initUserMedia_ = function (r, e) {
      t.navigator.getUserMedia(
        { video: !0, audio: !(!e || !e.audio) },
        function (e) {
          try {
            r.src = t.URL.createObjectURL(e);
          } catch (t) {
            r.src = e;
          }
        },
        function () {
          throw Error('Cannot capture user camera.');
        }
      );
    }),
    (tracking.isNode = function (t) {
      return t.nodeType || this.isWindow(t);
    }),
    (tracking.isWindow = function (t) {
      return Boolean(t && t.alert && t.document);
    }),
    (tracking.one = function (t, r) {
      return this.isNode(t) ? t : (r || document).querySelector(t);
    }),
    (tracking.track = function (t, r, e) {
      if (!(t = tracking.one(t))) throw new Error('Element not found, try a different element or selector.');
      if (!r) throw new Error('Tracker not specified, try `tracking.track(element, new tracking.FaceTracker())`.');
      switch (t.nodeName.toLowerCase()) {
        case 'canvas':
          return this.trackCanvas_(t, r, e);
        case 'img':
          return this.trackImg_(t, r, e);
        case 'video':
          return e && e.camera && this.initUserMedia_(t, e), this.trackVideo_(t, r, e);
        default:
          throw new Error('Element not supported, try in a canvas, img, or video.');
      }
    }),
    (tracking.trackCanvas_ = function (t, r) {
      const e = this;
      const n = new tracking.TrackerTask(r);
      return (
        n.on('run', function () {
          e.trackCanvasInternal_(t, r);
        }),
        n.run()
      );
    }),
    (tracking.trackCanvasInternal_ = function (t, r) {
      const e = t.width;
      const n = t.height;
      const i = t.getContext('2d').getImageData(0, 0, e, n);
      r.track(i.data, e, n);
    }),
    (tracking.trackImg_ = function (t, r) {
      const e = t.width;
      const n = t.height;
      const i = document.createElement('canvas');
      (i.width = e), (i.height = n);
      const a = new tracking.TrackerTask(r);
      return (
        a.on('run', function () {
          tracking.Canvas.loadImage(i, t.src, 0, 0, e, n, function () {
            tracking.trackCanvasInternal_(i, r);
          });
        }),
        a.run()
      );
    }),
    (tracking.trackVideo_ = function (r, e) {
      let n;
      let i;
      let a;
      const o = document.createElement('canvas');
      const c = o.getContext('2d');
      const s = function () {
        (n = r.offsetWidth), (i = r.offsetHeight), (o.width = n), (o.height = i);
      };
      s(), r.addEventListener('resize', s);
      const h = function () {
        a = t.requestAnimationFrame(function () {
          if (r.readyState === r.HAVE_ENOUGH_DATA) {
            try {
              c.drawImage(r, 0, 0, n, i);
            } catch (t) {}
            tracking.trackCanvasInternal_(o, e);
          }
          h();
        });
      };
      const g = new tracking.TrackerTask(e);
      return (
        g.on('stop', function () {
          t.cancelAnimationFrame(a);
        }),
        g.on('run', function () {
          h();
        }),
        g.run()
      );
    }),
    t.URL || (t.URL = t.URL || t.webkitURL || t.msURL || t.oURL),
    navigator.getUserMedia ||
      (navigator.getUserMedia =
        navigator.getUserMedia ||
        navigator.webkitGetUserMedia ||
        navigator.mozGetUserMedia ||
        navigator.msGetUserMedia);
})(window),
  (tracking.EventEmitter = function () {}),
  (tracking.EventEmitter.prototype.events_ = null),
  (tracking.EventEmitter.prototype.addListener = function (t, r) {
    if (typeof r !== 'function') throw new TypeError('Listener must be a function');
    return (
      this.events_ || (this.events_ = {}),
      this.emit('newListener', t, r),
      this.events_[t] || (this.events_[t] = []),
      this.events_[t].push(r),
      this
    );
  }),
  (tracking.EventEmitter.prototype.listeners = function (t) {
    return this.events_ && this.events_[t];
  }),
  (tracking.EventEmitter.prototype.emit = function (t) {
    const r = this.listeners(t);
    if (r) {
      for (let e = Array.prototype.slice.call(arguments, 1), n = 0; n < r.length; n++) r[n] && r[n].apply(this, e);
      return !0;
    }
    return !1;
  }),
  (tracking.EventEmitter.prototype.on = tracking.EventEmitter.prototype.addListener),
  (tracking.EventEmitter.prototype.once = function (t, r) {
    const e = this;
    e.on(t, function n() {
      e.removeListener(t, n), r.apply(this, arguments);
    });
  }),
  (tracking.EventEmitter.prototype.removeAllListeners = function (t) {
    return this.events_ ? (t ? delete this.events_[t] : delete this.events_, this) : this;
  }),
  (tracking.EventEmitter.prototype.removeListener = function (t, r) {
    if (typeof r !== 'function') throw new TypeError('Listener must be a function');
    if (!this.events_) return this;
    const e = this.listeners(t);
    if (Array.isArray(e)) {
      const n = e.indexOf(r);
      if (n < 0) return this;
      e.splice(n, 1);
    }
    return this;
  }),
  (tracking.EventEmitter.prototype.setMaxListeners = function () {
    throw new Error('Not implemented');
  }),
  (tracking.Canvas = {}),
  (tracking.Canvas.loadImage = function (t, r, e, n, i, a, o) {
    const c = this;
    let s = new window.Image();
    (s.crossOrigin = '*'),
      (s.onload = function () {
        const r = t.getContext('2d');
        (t.width = i), (t.height = a), r.drawImage(s, e, n, i, a), o && o.call(c), (s = null);
      }),
      (s.src = r);
  }),
  (tracking.DisjointSet = function (t) {
    if (void 0 === t) throw new Error('DisjointSet length not specified.');
    (this.length = t), (this.parent = new Uint32Array(t));
    for (let r = 0; r < t; r++) this.parent[r] = r;
  }),
  (tracking.DisjointSet.prototype.length = null),
  (tracking.DisjointSet.prototype.parent = null),
  (tracking.DisjointSet.prototype.find = function (t) {
    return this.parent[t] === t ? t : (this.parent[t] = this.find(this.parent[t]));
  }),
  (tracking.DisjointSet.prototype.union = function (t, r) {
    const e = this.find(t);
    const n = this.find(r);
    this.parent[e] = n;
  }),
  (tracking.Image = {}),
  (tracking.Image.blur = function (t, r, e, n) {
    if ((n = Math.abs(n)) <= 1) throw new Error('Diameter should be greater than 1.');
    for (
      var i = n / 2,
        a = Math.ceil(n) + (1 - (Math.ceil(n) % 2)),
        o = new Float32Array(a),
        c = (i + 0.5) / 3,
        s = c * c,
        h = 1 / Math.sqrt(2 * Math.PI * s),
        g = -1 / (2 * c * c),
        k = 0,
        f = Math.floor(a / 2),
        u = 0;
      u < a;
      u++
    ) {
      const l = u - f;
      const p = h * Math.exp(l * l * g);
      (o[u] = p), (k += p);
    }
    for (let v = 0; v < o.length; v++) o[v] /= k;
    return this.separableConvolve(t, r, e, o, o, !1);
  }),
  (tracking.Image.computeIntegralImage = function (t, r, e, n, i, a, o) {
    if (arguments.length < 4)
      throw new Error('You should specify at least one output array in the order: sum, square, tilted, sobel.');
    let c;
    o && (c = tracking.Image.sobel(t, r, e));
    for (let s = 0; s < e; s++)
      for (let h = 0; h < r; h++) {
        const g = s * r * 4 + 4 * h;
        const k = ~~(0.299 * t[g] + 0.587 * t[g + 1] + 0.114 * t[g + 2]);
        if ((n && this.computePixelValueSAT_(n, r, s, h, k), i && this.computePixelValueSAT_(i, r, s, h, k * k), a)) {
          const f = g - 4 * r;
          const u = ~~(0.299 * t[f] + 0.587 * t[f + 1] + 0.114 * t[f + 2]);
          this.computePixelValueRSAT_(a, r, s, h, k, u || 0);
        }
        o && this.computePixelValueSAT_(o, r, s, h, c[g]);
      }
  }),
  (tracking.Image.computePixelValueRSAT_ = function (t, r, e, n, i, a) {
    const o = e * r + n;
    t[o] = (t[o - r - 1] || 0) + (t[o - r + 1] || 0) - (t[o - r - r] || 0) + i + a;
  }),
  (tracking.Image.computePixelValueSAT_ = function (t, r, e, n, i) {
    const a = e * r + n;
    t[a] = (t[a - r] || 0) + (t[a - 1] || 0) + i - (t[a - r - 1] || 0);
  }),
  (tracking.Image.grayscale = function (t, r, e, n) {
    for (var i = new Uint8ClampedArray(n ? t.length : t.length >> 2), a = 0, o = 0, c = 0; c < e; c++)
      for (let s = 0; s < r; s++) {
        const h = 0.299 * t[o] + 0.587 * t[o + 1] + 0.114 * t[o + 2];
        (i[a++] = h), n && ((i[a++] = h), (i[a++] = h), (i[a++] = t[o + 3])), (o += 4);
      }
    return i;
  }),
  (tracking.Image.horizontalConvolve = function (t, r, e, n, i) {
    for (var a = n.length, o = Math.floor(a / 2), c = new Float32Array(r * e * 4), s = i ? 1 : 0, h = 0; h < e; h++)
      for (let g = 0; g < r; g++) {
        for (var k = h, f = g, u = 4 * (h * r + g), l = 0, p = 0, v = 0, m = 0, y = 0; y < a; y++) {
          const d = 4 * (k * r + Math.min(r - 1, Math.max(0, f + y - o)));
          const w = n[y];
          (l += t[d] * w), (p += t[d + 1] * w), (v += t[d + 2] * w), (m += t[d + 3] * w);
        }
        (c[u] = l), (c[u + 1] = p), (c[u + 2] = v), (c[u + 3] = m + s * (255 - m));
      }
    return c;
  }),
  (tracking.Image.verticalConvolve = function (t, r, e, n, i) {
    for (var a = n.length, o = Math.floor(a / 2), c = new Float32Array(r * e * 4), s = i ? 1 : 0, h = 0; h < e; h++)
      for (let g = 0; g < r; g++) {
        for (var k = h, f = g, u = 4 * (h * r + g), l = 0, p = 0, v = 0, m = 0, y = 0; y < a; y++) {
          const d = 4 * (Math.min(e - 1, Math.max(0, k + y - o)) * r + f);
          const w = n[y];
          (l += t[d] * w), (p += t[d + 1] * w), (v += t[d + 2] * w), (m += t[d + 3] * w);
        }
        (c[u] = l), (c[u + 1] = p), (c[u + 2] = v), (c[u + 3] = m + s * (255 - m));
      }
    return c;
  }),
  (tracking.Image.separableConvolve = function (t, r, e, n, i, a) {
    const o = this.verticalConvolve(t, r, e, i, a);
    return this.horizontalConvolve(o, r, e, n, a);
  }),
  (tracking.Image.sobel = function (t, r, e) {
    t = this.grayscale(t, r, e, !0);
    for (
      var n = new Float32Array(r * e * 4),
        i = new Float32Array([-1, 0, 1]),
        a = new Float32Array([1, 2, 1]),
        o = this.separableConvolve(t, r, e, i, a),
        c = this.separableConvolve(t, r, e, a, i),
        s = 0;
      s < n.length;
      s += 4
    ) {
      const h = o[s];
      const g = c[s];
      const k = Math.sqrt(g * g + h * h);
      (n[s] = k), (n[s + 1] = k), (n[s + 2] = k), (n[s + 3] = 255);
    }
    return n;
  }),
  (tracking.ViolaJones = {}),
  (tracking.ViolaJones.REGIONS_OVERLAP = 0.5),
  (tracking.ViolaJones.classifiers = {}),
  (tracking.ViolaJones.detect = function (t, r, e, n, i, a, o, c) {
    let s;
    let h = 0;
    const g = [];
    const k = new Int32Array(r * e);
    const f = new Int32Array(r * e);
    const u = new Int32Array(r * e);
    o > 0 && (s = new Int32Array(r * e)), tracking.Image.computeIntegralImage(t, r, e, k, f, u, s);
    for (let l = c[0], p = c[1], v = n * i, m = (v * l) | 0, y = (v * p) | 0; m < r && y < e; ) {
      for (let d = (v * a + 0.5) | 0, w = 0; w < e - y; w += d)
        for (let T = 0; T < r - m; T += d)
          (o > 0 && this.isTriviallyExcluded(o, s, w, T, r, m, y)) ||
            (this.evalStages_(c, k, f, u, w, T, r, m, y, v) && (g[h++] = { width: m, height: y, x: T, y: w }));
      (m = ((v *= i) * l) | 0), (y = (v * p) | 0);
    }
    return this.mergeRectangles_(g);
  }),
  (tracking.ViolaJones.isTriviallyExcluded = function (t, r, e, n, i, a, o) {
    const c = e * i + n;
    const s = c + a;
    const h = c + o * i;
    const g = h + a;
    return (r[c] - r[s] - r[h] + r[g]) / (a * o * 255) < t;
  }),
  (tracking.ViolaJones.evalStages_ = function (t, r, e, n, i, a, o, c, s, h) {
    const g = 1 / (c * s);
    const k = i * o + a;
    const f = k + c;
    const u = k + s * o;
    const l = u + c;
    const p = (r[k] - r[f] - r[u] + r[l]) * g;
    const v = (e[k] - e[f] - e[u] + e[l]) * g - p * p;
    let m = 1;
    v > 0 && (m = Math.sqrt(v));
    for (let y = t.length, d = 2; d < y; ) {
      for (var w = 0, T = t[d++], C = t[d++]; C--; ) {
        for (var _ = 0, E = t[d++], M = t[d++], x = 0; x < M; x++) {
          var I;
          var b;
          var O;
          var A;
          const S = (a + t[d++] * h + 0.5) | 0;
          const D = (i + t[d++] * h + 0.5) | 0;
          const R = (t[d++] * h + 0.5) | 0;
          const j = (t[d++] * h + 0.5) | 0;
          const F = t[d++];
          E
            ? ((b = S + (D - 1) * o),
              (O = S - j + (D + j - 1) * o),
              (A = S + R + (D + R - 1) * o),
              (_ += (n[(I = S - j + R + (D + R + j - 1) * o)] + n[b] - n[O] - n[A]) * F))
            : ((b = (I = D * o + S) + R), (A = (O = I + j * o) + R), (_ += (r[I] - r[b] - r[O] + r[A]) * F));
        }
        const L = t[d++];
        const V = t[d++];
        const U = t[d++];
        w += _ * g < L * m ? V : U;
      }
      if (w < T) return !1;
    }
    return !0;
  }),
  (tracking.ViolaJones.mergeRectangles_ = function (t) {
    for (var r = new tracking.DisjointSet(t.length), e = 0; e < t.length; e++)
      for (let n = t[e], i = 0; i < t.length; i++) {
        const a = t[i];
        if (
          tracking.Math.intersectRect(n.x, n.y, n.x + n.width, n.y + n.height, a.x, a.y, a.x + a.width, a.y + a.height)
        ) {
          const o = Math.max(n.x, a.x);
          const c = Math.max(n.y, a.y);
          const s = (o - Math.min(n.x + n.width, a.x + a.width)) * (c - Math.min(n.y + n.height, a.y + a.height));
          const h = n.width * n.height;
          const g = a.width * a.height;
          s / (h * (h / g)) >= this.REGIONS_OVERLAP && s / (g * (h / g)) >= this.REGIONS_OVERLAP && r.union(e, i);
        }
      }
    for (var k = {}, f = 0; f < r.length; f++) {
      const u = r.find(f);
      k[u]
        ? (k[u].total++,
          (k[u].width += t[f].width),
          (k[u].height += t[f].height),
          (k[u].x += t[f].x),
          (k[u].y += t[f].y))
        : (k[u] = {
            total: 1,
            width: t[f].width,
            height: t[f].height,
            x: t[f].x,
            y: t[f].y
          });
    }
    const l = [];
    return (
      Object.keys(k).forEach(function (t) {
        const r = k[t];
        l.push({
          total: r.total,
          width: (r.width / r.total + 0.5) | 0,
          height: (r.height / r.total + 0.5) | 0,
          x: (r.x / r.total + 0.5) | 0,
          y: (r.y / r.total + 0.5) | 0
        });
      }),
      l
    );
  }),
  (tracking.Brief = {}),
  (tracking.Brief.N = 512),
  (tracking.Brief.randomImageOffsets_ = {}),
  (tracking.Brief.randomWindowOffsets_ = null),
  (tracking.Brief.getDescriptors = function (t, r, e) {
    for (
      var n = new Int32Array((e.length >> 1) * (this.N >> 5)), i = 0, a = this.getRandomOffsets_(r), o = 0, c = 0;
      c < e.length;
      c += 2
    )
      for (let s = r * e[c + 1] + e[c], h = 0, g = 0, k = this.N; g < k; g++)
        t[a[h++] + s] < t[a[h++] + s] && (i |= 1 << (31 & g)), (g + 1) & 31 || ((n[o++] = i), (i = 0));
    return n;
  }),
  (tracking.Brief.match = function (t, r, e, n) {
    for (var i = t.length >> 1, a = e.length >> 1, o = new Array(i), c = 0; c < i; c++) {
      for (var s = 1 / 0, h = 0, g = 0; g < a; g++) {
        for (var k = 0, f = 0, u = this.N >> 5; f < u; f++)
          k += tracking.Math.hammingWeight(r[c * u + f] ^ n[g * u + f]);
        k < s && ((s = k), (h = g));
      }
      o[c] = {
        index1: c,
        index2: h,
        keypoint1: [t[2 * c], t[2 * c + 1]],
        keypoint2: [e[2 * h], e[2 * h + 1]],
        confidence: 1 - s / this.N
      };
    }
    return o;
  }),
  (tracking.Brief.reciprocalMatch = function (t, r, e, n) {
    const i = [];
    if (t.length === 0 || e.length === 0) return i;
    for (let a = tracking.Brief.match(t, r, e, n), o = tracking.Brief.match(e, n, t, r), c = 0; c < a.length; c++)
      o[a[c].index2].index2 === c && i.push(a[c]);
    return i;
  }),
  (tracking.Brief.getRandomOffsets_ = function (t) {
    if (!this.randomWindowOffsets_) {
      for (var r = 0, e = new Int32Array(4 * this.N), n = 0; n < this.N; n++)
        (e[r++] = Math.round(tracking.Math.uniformRandom(-15, 16))),
          (e[r++] = Math.round(tracking.Math.uniformRandom(-15, 16))),
          (e[r++] = Math.round(tracking.Math.uniformRandom(-15, 16))),
          (e[r++] = Math.round(tracking.Math.uniformRandom(-15, 16)));
      this.randomWindowOffsets_ = e;
    }
    if (!this.randomImageOffsets_[t]) {
      for (var i = 0, a = new Int32Array(2 * this.N), o = 0; o < this.N; o++)
        (a[i++] = this.randomWindowOffsets_[4 * o] * t + this.randomWindowOffsets_[4 * o + 1]),
          (a[i++] = this.randomWindowOffsets_[4 * o + 2] * t + this.randomWindowOffsets_[4 * o + 3]);
      this.randomImageOffsets_[t] = a;
    }
    return this.randomImageOffsets_[t];
  }),
  (tracking.Fast = {}),
  (tracking.Fast.THRESHOLD = 40),
  (tracking.Fast.circles_ = {}),
  (tracking.Fast.findCorners = function (t, r, e, n) {
    const i = this.getCircleOffsets_(r);
    const a = new Int32Array(16);
    const o = [];
    void 0 === n && (n = this.THRESHOLD);
    for (let c = 3; c < e - 3; c++)
      for (let s = 3; s < r - 3; s++) {
        for (var h = c * r + s, g = t[h], k = 0; k < 16; k++) a[k] = t[h + i[k]];
        this.isCorner(g, a, n) && (o.push(s, c), (s += 3));
      }
    return o;
  }),
  (tracking.Fast.isBrighter = function (t, r, e) {
    return t - r > e;
  }),
  (tracking.Fast.isCorner = function (t, r, e) {
    if (this.isTriviallyExcluded(r, t, e)) return !1;
    for (let n = 0; n < 16; n++) {
      for (var i = !0, a = !0, o = 0; o < 9; o++) {
        const c = r[(n + o) & 15];
        if (!this.isBrighter(t, c, e) && ((a = !1), !1 === i)) break;
        if (!this.isDarker(t, c, e) && ((i = !1), !1 === a)) break;
      }
      if (a || i) return !0;
    }
    return !1;
  }),
  (tracking.Fast.isDarker = function (t, r, e) {
    return r - t > e;
  }),
  (tracking.Fast.isTriviallyExcluded = function (t, r, e) {
    let n = 0;
    const i = t[8];
    const a = t[12];
    const o = t[4];
    const c = t[0];
    return (
      this.isBrighter(c, r, e) && n++,
      this.isBrighter(o, r, e) && n++,
      this.isBrighter(i, r, e) && n++,
      this.isBrighter(a, r, e) && n++,
      n < 3 &&
        ((n = 0),
        this.isDarker(c, r, e) && n++,
        this.isDarker(o, r, e) && n++,
        this.isDarker(i, r, e) && n++,
        this.isDarker(a, r, e) && n++,
        n < 3)
    );
  }),
  (tracking.Fast.getCircleOffsets_ = function (t) {
    if (this.circles_[t]) return this.circles_[t];
    const r = new Int32Array(16);
    return (
      (r[0] = -t - t - t),
      (r[1] = r[0] + 1),
      (r[2] = r[1] + t + 1),
      (r[3] = r[2] + t + 1),
      (r[4] = r[3] + t),
      (r[5] = r[4] + t),
      (r[6] = r[5] + t - 1),
      (r[7] = r[6] + t - 1),
      (r[8] = r[7] - 1),
      (r[9] = r[8] - 1),
      (r[10] = r[9] - t - 1),
      (r[11] = r[10] - t - 1),
      (r[12] = r[11] - t),
      (r[13] = r[12] - t),
      (r[14] = r[13] - t + 1),
      (r[15] = r[14] - t + 1),
      (this.circles_[t] = r),
      r
    );
  }),
  (tracking.Math = {}),
  (tracking.Math.distance = function (t, r, e, n) {
    const i = e - t;
    const a = n - r;
    return Math.sqrt(i * i + a * a);
  }),
  (tracking.Math.hammingWeight = function (t) {
    return (
      (16843009 *
        (((t = (858993459 & (t -= (t >> 1) & 1431655765)) + ((t >> 2) & 858993459)) + (t >> 4)) & 252645135)) >>
      24
    );
  }),
  (tracking.Math.uniformRandom = function (t, r) {
    return t + Math.random() * (r - t);
  }),
  (tracking.Math.intersectRect = function (t, r, e, n, i, a, o, c) {
    return !(i > e || o < t || a > n || c < r);
  }),
  (tracking.Matrix = {}),
  (tracking.Matrix.forEach = function (t, r, e, n, i) {
    i = i || 1;
    for (let a = 0; a < e; a += i)
      for (let o = 0; o < r; o += i) {
        const c = a * r * 4 + 4 * o;
        n.call(this, t[c], t[c + 1], t[c + 2], t[c + 3], c, a, o);
      }
  }),
  (tracking.EPnP = {}),
  (tracking.EPnP.solve = function (t, r, e) {}),
  (tracking.Tracker = function () {
    tracking.Tracker.base(this, 'constructor');
  }),
  tracking.inherits(tracking.Tracker, tracking.EventEmitter),
  (tracking.Tracker.prototype.track = function () {}),
  (tracking.TrackerTask = function (t) {
    if ((tracking.TrackerTask.base(this, 'constructor'), !t)) throw new Error('Tracker instance not specified.');
    this.setTracker(t);
  }),
  tracking.inherits(tracking.TrackerTask, tracking.EventEmitter),
  (tracking.TrackerTask.prototype.tracker_ = null),
  (tracking.TrackerTask.prototype.running_ = !1),
  (tracking.TrackerTask.prototype.getTracker = function () {
    return this.tracker_;
  }),
  (tracking.TrackerTask.prototype.inRunning = function () {
    return this.running_;
  }),
  (tracking.TrackerTask.prototype.setRunning = function (t) {
    this.running_ = t;
  }),
  (tracking.TrackerTask.prototype.setTracker = function (t) {
    this.tracker_ = t;
  }),
  (tracking.TrackerTask.prototype.run = function () {
    const t = this;
    if (!this.inRunning())
      return (
        this.setRunning(!0),
        (this.reemitTrackEvent_ = function (r) {
          t.emit('track', r);
        }),
        this.tracker_.on('track', this.reemitTrackEvent_),
        this.emit('run'),
        this
      );
  }),
  (tracking.TrackerTask.prototype.stop = function () {
    if (this.inRunning())
      return (
        this.setRunning(!1), this.emit('stop'), this.tracker_.removeListener('track', this.reemitTrackEvent_), this
      );
  }),
  (function () {
    (tracking.ColorTracker = function (t) {
      tracking.ColorTracker.base(this, 'constructor'),
        typeof t === 'string' && (t = [t]),
        t &&
          (t.forEach(function (t) {
            if (!tracking.ColorTracker.getColor(t))
              throw new Error('Color not valid, try `new tracking.ColorTracker("magenta")`.');
          }),
          this.setColors(t));
    }),
      tracking.inherits(tracking.ColorTracker, tracking.Tracker),
      (tracking.ColorTracker.knownColors_ = {}),
      (tracking.ColorTracker.neighbours_ = {}),
      (tracking.ColorTracker.registerColor = function (t, r) {
        tracking.ColorTracker.knownColors_[t] = r;
      }),
      (tracking.ColorTracker.getColor = function (t) {
        return tracking.ColorTracker.knownColors_[t];
      }),
      (tracking.ColorTracker.prototype.colors = ['magenta']),
      (tracking.ColorTracker.prototype.minDimension = 20),
      (tracking.ColorTracker.prototype.maxDimension = 1 / 0),
      (tracking.ColorTracker.prototype.minGroupSize = 30),
      (tracking.ColorTracker.prototype.calculateDimensions_ = function (t, r) {
        for (var e = -1, n = -1, i = 1 / 0, a = 1 / 0, o = 0; o < r; o += 2) {
          const c = t[o];
          const s = t[o + 1];
          c < i && (i = c), c > e && (e = c), s < a && (a = s), s > n && (n = s);
        }
        return { width: e - i, height: n - a, x: i, y: a };
      }),
      (tracking.ColorTracker.prototype.getColors = function () {
        return this.colors;
      }),
      (tracking.ColorTracker.prototype.getMinDimension = function () {
        return this.minDimension;
      }),
      (tracking.ColorTracker.prototype.getMaxDimension = function () {
        return this.maxDimension;
      }),
      (tracking.ColorTracker.prototype.getMinGroupSize = function () {
        return this.minGroupSize;
      }),
      (tracking.ColorTracker.prototype.getNeighboursForWidth_ = function (t) {
        if (tracking.ColorTracker.neighbours_[t]) return tracking.ColorTracker.neighbours_[t];
        const r = new Int32Array(8);
        return (
          (r[0] = 4 * -t),
          (r[1] = 4 * -t + 4),
          (r[2] = 4),
          (r[3] = 4 * t + 4),
          (r[4] = 4 * t),
          (r[5] = 4 * t - 4),
          (r[6] = -4),
          (r[7] = 4 * -t - 4),
          (tracking.ColorTracker.neighbours_[t] = r),
          r
        );
      }),
      (tracking.ColorTracker.prototype.mergeRectangles_ = function (t) {
        for (var r, e = [], n = this.getMinDimension(), i = this.getMaxDimension(), a = 0; a < t.length; a++) {
          const o = t[a];
          r = !0;
          for (let c = a + 1; c < t.length; c++) {
            const s = t[c];
            if (
              tracking.Math.intersectRect(
                o.x,
                o.y,
                o.x + o.width,
                o.y + o.height,
                s.x,
                s.y,
                s.x + s.width,
                s.y + s.height
              )
            ) {
              r = !1;
              const h = Math.min(o.x, s.x);
              const g = Math.min(o.y, s.y);
              const k = Math.max(o.x + o.width, s.x + s.width);
              const f = Math.max(o.y + o.height, s.y + s.height);
              (s.height = f - g), (s.width = k - h), (s.x = h), (s.y = g);
              break;
            }
          }
          r && o.width >= n && o.height >= n && o.width <= i && o.height <= i && e.push(o);
        }
        return e;
      }),
      (tracking.ColorTracker.prototype.setColors = function (t) {
        this.colors = t;
      }),
      (tracking.ColorTracker.prototype.setMinDimension = function (t) {
        this.minDimension = t;
      }),
      (tracking.ColorTracker.prototype.setMaxDimension = function (t) {
        this.maxDimension = t;
      }),
      (tracking.ColorTracker.prototype.setMinGroupSize = function (t) {
        this.minGroupSize = t;
      }),
      (tracking.ColorTracker.prototype.track = function (t, r, e) {
        const n = this;
        const i = this.getColors();
        if (!i) throw new Error('Colors not specified, try `new tracking.ColorTracker("magenta")`.');
        let a = [];
        i.forEach(function (i) {
          a = a.concat(n.trackColor_(t, r, e, i));
        }),
          this.emit('track', { data: a });
      }),
      (tracking.ColorTracker.prototype.trackColor_ = function (e, n, i, a) {
        let o;
        let c;
        let s;
        let h;
        let g;
        const k = tracking.ColorTracker.knownColors_[a];
        const f = new Int32Array(e.length >> 2);
        const u = new Int8Array(e.length);
        const l = this.getMinGroupSize();
        const p = this.getNeighboursForWidth_(n);
        const v = new Int32Array(e.length);
        const m = [];
        let y = -4;
        if (!k) return m;
        for (let d = 0; d < i; d++)
          for (let w = 0; w < n; w++)
            if (!u[(y += 4)]) {
              for (o = 0, g = -1, v[++g] = y, v[++g] = d, v[++g] = w, u[y] = 1; g >= 0; )
                if (((s = v[g--]), (c = v[g--]), k(e[(h = v[g--])], e[h + 1], e[h + 2], e[h + 3], h, c, s))) {
                  (f[o++] = s), (f[o++] = c);
                  for (let T = 0; T < p.length; T++) {
                    const C = h + p[T];
                    const _ = c + t[T];
                    const E = s + r[T];
                    !u[C] &&
                      _ >= 0 &&
                      _ < i &&
                      E >= 0 &&
                      E < n &&
                      ((v[++g] = C), (v[++g] = _), (v[++g] = E), (u[C] = 1));
                  }
                }
              if (o >= l) {
                const M = this.calculateDimensions_(f, o);
                M && ((M.color = a), m.push(M));
              }
            }
        return this.mergeRectangles_(m);
      }),
      tracking.ColorTracker.registerColor('cyan', function (t, r, e) {
        const n = t - 0;
        const i = r - 255;
        const a = e - 255;
        return (r - t >= 50 && e - t >= 70) || n * n + i * i + a * a < 6400;
      }),
      tracking.ColorTracker.registerColor('magenta', function (t, r, e) {
        const n = t - 255;
        const i = r - 0;
        const a = e - 255;
        return (t - r >= 50 && e - r >= 50) || n * n + i * i + a * a < 19600;
      }),
      tracking.ColorTracker.registerColor('yellow', function (t, r, e) {
        const n = t - 255;
        const i = r - 255;
        const a = e - 0;
        return (t - e >= 50 && r - e >= 50) || n * n + i * i + a * a < 1e4;
      });
    var t = new Int32Array([-1, -1, 0, 1, 1, 1, 0, -1]);
    var r = new Int32Array([0, 1, 1, 1, 0, -1, -1, -1]);
  })(),
  (tracking.ObjectTracker = function (t) {
    tracking.ObjectTracker.base(this, 'constructor'),
      t &&
        (Array.isArray(t) || (t = [t]),
        Array.isArray(t) &&
          t.forEach(function (r, e) {
            if ((typeof r === 'string' && (t[e] = tracking.ViolaJones.classifiers[r]), !t[e]))
              throw new Error('Object classifier not valid, try `new tracking.ObjectTracker("face")`.');
          })),
      this.setClassifiers(t);
  }),
  tracking.inherits(tracking.ObjectTracker, tracking.Tracker),
  (tracking.ObjectTracker.prototype.edgesDensity = 0.2),
  (tracking.ObjectTracker.prototype.initialScale = 1),
  (tracking.ObjectTracker.prototype.scaleFactor = 1.25),
  (tracking.ObjectTracker.prototype.stepSize = 1.5),
  (tracking.ObjectTracker.prototype.getClassifiers = function () {
    return this.classifiers;
  }),
  (tracking.ObjectTracker.prototype.getEdgesDensity = function () {
    return this.edgesDensity;
  }),
  (tracking.ObjectTracker.prototype.getInitialScale = function () {
    return this.initialScale;
  }),
  (tracking.ObjectTracker.prototype.getScaleFactor = function () {
    return this.scaleFactor;
  }),
  (tracking.ObjectTracker.prototype.getStepSize = function () {
    return this.stepSize;
  }),
  (tracking.ObjectTracker.prototype.track = function (t, r, e) {
    const n = this;
    const i = this.getClassifiers();
    if (!i) throw new Error('Object classifier not specified, try `new tracking.ObjectTracker("face")`.');
    let a = [];
    i.forEach(function (i) {
      a = a.concat(
        tracking.ViolaJones.detect(
          t,
          r,
          e,
          n.getInitialScale(),
          n.getScaleFactor(),
          n.getStepSize(),
          n.getEdgesDensity(),
          i
        )
      );
    }),
      this.emit('track', { data: a });
  }),
  (tracking.ObjectTracker.prototype.setClassifiers = function (t) {
    this.classifiers = t;
  }),
  (tracking.ObjectTracker.prototype.setEdgesDensity = function (t) {
    this.edgesDensity = t;
  }),
  (tracking.ObjectTracker.prototype.setInitialScale = function (t) {
    this.initialScale = t;
  }),
  (tracking.ObjectTracker.prototype.setScaleFactor = function (t) {
    this.scaleFactor = t;
  }),
  (tracking.ObjectTracker.prototype.setStepSize = function (t) {
    this.stepSize = t;
  });
