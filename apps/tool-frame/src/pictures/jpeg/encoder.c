/*
 * A baseline JPEG encoder that takes a picture row by row (docs/tools/images.md, "Writing a JPG").
 *
 * Browsers choose the subsampling themselves and take whole canvases only. This one is told the tables
 * and the sampling, and needs memory for one row of blocks. The headers are written in write.ts.
 *
 * Freestanding: no library is linked in. "pnpm jpeg:build" makes encoder.wasm from this file.
 * After ITU-T T.81. The transform is the plain one, split into even and odd parts.
 */
typedef unsigned char u8;
typedef unsigned short u16;
typedef unsigned int u32;
typedef unsigned long long u64;

#define EXPORT(name) __attribute__((export_name(#name)))
#define COMPONENTS 3

extern u8 __heap_base;

static const u8 ZIGZAG[64] = {
    0,  1,  8,  16, 9,  2,  3,  10, 17, 24, 32, 25, 18, 11, 4,  5,  12, 19, 26, 33, 40, 48,
    41, 34, 27, 20, 13, 6,  7,  14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23,
    30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63};

/* Set by the caller: two tables of 64 steps, for lightness and colour, row by row. */
static u8 steps[2][64];
/* For each code table (DC and AC of lightness, DC and AC of colour): 16 counts, then the symbols. */
static u8 lists[4][16 + 256];

static float shares[2][64];
static u32 often[4][257];
static u32 codes[4][256];
static u8 lengths[4][256];

static int width, across, down, padded;
static u8 *rows;
static float *planes[COMPONENTS];
static u8 *out;
static u32 written;
static u64 bits;
static int waiting;
static int before[COMPONENTS];
static int isCounting;

EXPORT(steps) u8 *stepsAt(void) { return &steps[0][0]; }
EXPORT(lists) u8 *listsAt(void) { return &lists[0][0]; }
EXPORT(rows) u8 *rowsAt(void) { return rows; }
EXPORT(out) u8 *outAt(void) { return out; }

/* Returns 0 when the device has no memory left. "h" and "v" are 1 or 2. */
EXPORT(begin) int begin(int wide, int h, int v) {
  width = wide;
  across = h;
  down = v;
  const int unit = 8 * h;
  padded = (wide + unit - 1) / unit * unit;
  const u32 plane = (u32)padded * 8 * v;
  /* At worst 64 codes of 27 bits in a block, each byte of them followed by a zero. */
  const u32 blocks = (u32)(padded / 8) * v * COMPONENTS;
  const u32 needed = plane * 4 + plane * 4 * COMPONENTS + blocks * 448 + 64;
  u32 at = ((u32)&__heap_base + 15) & ~15u;
  const u32 pages = (at + needed + 65535) >> 16;
  const u32 has = __builtin_wasm_memory_size(0);
  if (pages > has && __builtin_wasm_memory_grow(0, pages - has) == (unsigned long)-1) return 0;
  rows = (u8 *)at;
  at += plane * 4;
  for (int c = 0; c < COMPONENTS; c++) {
    planes[c] = (float *)at;
    at += plane * 4;
  }
  out = (u8 *)at;
  for (int t = 0; t < 2; t++)
    for (int i = 0; i < 64; i++) shares[t][i] = 1.0f / (steps[t][i] ? steps[t][i] : 1);
  for (int t = 0; t < 4; t++)
    for (int i = 0; i < 257; i++) often[t][i] = 0;
  for (int c = 0; c < COMPONENTS; c++) before[c] = 0;
  bits = 0;
  waiting = 0;
  isCounting = 1;
  return 1;
}

static void put(u32 code, int length) {
  bits = (bits << length) | code;
  waiting += length;
  while (waiting >= 8) {
    waiting -= 8;
    const u8 byte = (u8)(bits >> waiting);
    out[written++] = byte;
    if (byte == 0xff) out[written++] = 0;
  }
}

static void symbol(int table, int value) {
  if (isCounting) often[table][value]++;
  else put(codes[table][value], lengths[table][value]);
}

static int sizeOf(int value) { return value == 0 ? 0 : 32 - __builtin_clz(value < 0 ? -value : value); }

static void extra(int value, int size) {
  if (!isCounting && size > 0) put((u32)(value < 0 ? value - 1 : value) & ((1u << size) - 1), size);
}

/* Halves of the cosines of k times pi / 16. */
#define C1 0.4903926402f
#define C2 0.4619397663f
#define C3 0.4157348062f
#define C4 0.3535533906f
#define C5 0.2777851165f
#define C6 0.1913417162f
#define C7 0.0975451610f

static void transform(float *x, int step) {
  const float s0 = x[0] + x[7 * step], d0 = x[0] - x[7 * step];
  const float s1 = x[step] + x[6 * step], d1 = x[step] - x[6 * step];
  const float s2 = x[2 * step] + x[5 * step], d2 = x[2 * step] - x[5 * step];
  const float s3 = x[3 * step] + x[4 * step], d3 = x[3 * step] - x[4 * step];
  const float a = s0 + s3, b = s1 + s2, c = s0 - s3, d = s1 - s2;
  x[0] = (a + b) * C4;
  x[4 * step] = (a - b) * C4;
  x[2 * step] = c * C2 + d * C6;
  x[6 * step] = c * C6 - d * C2;
  x[step] = d0 * C1 + d1 * C3 + d2 * C5 + d3 * C7;
  x[3 * step] = d0 * C3 - d1 * C7 - d2 * C1 - d3 * C5;
  x[5 * step] = d0 * C5 - d1 * C1 + d2 * C7 + d3 * C3;
  x[7 * step] = d0 * C7 - d1 * C5 + d2 * C3 - d3 * C1;
}

/* The nearest whole number: beyond 2 ^ 23 a float has no room for more. */
static int nearest(float value) {
  union { float real; int whole; } number;
  number.real = value + 12582912.0f;
  return number.whole - 0x4b400000;
}

static void block(int component, const float *from, int stride) {
  const int table = component == 0 ? 0 : 1;
  float x[64];
  for (int row = 0; row < 8; row++)
    for (int column = 0; column < 8; column++) x[row * 8 + column] = from[row * stride + column];
  for (int row = 0; row < 8; row++) transform(x + row * 8, 1);
  for (int column = 0; column < 8; column++) transform(x + column, 8);
  int whole[64];
  for (int i = 0; i < 64; i++) whole[i] = nearest(x[i] * shares[table][i]);

  const int change = whole[0] - before[component];
  before[component] = whole[0];
  int size = sizeOf(change);
  symbol(table * 2, size);
  extra(change, size);
  int zeros = 0;
  for (int i = 1; i < 64; i++) {
    int value = whole[ZIGZAG[i]];
    if (value == 0) {
      zeros++;
      continue;
    }
    /* What a table for 8 bits can say. */
    if (value > 1023) value = 1023;
    if (value < -1023) value = -1023;
    for (; zeros > 15; zeros -= 16) symbol(table * 2 + 1, 0xf0);
    size = sizeOf(value);
    symbol(table * 2 + 1, zeros << 4 | size);
    extra(value, size);
    zeros = 0;
  }
  if (zeros > 0) symbol(table * 2 + 1, 0);
}

/*
 * Takes one row of blocks, of which "count" rows are filled with RGBA. The rest repeats the last one.
 * Returns how many bytes there are at "out". None while it counts.
 */
EXPORT(add) u32 add(int count) {
  const int high = 8 * down;
  written = 0;
  for (int y = 0; y < high; y++) {
    const u8 *row = rows + (u32)(y < count ? y : count - 1) * width * 4;
    const u32 to = (u32)y * padded;
    for (int x = 0; x < padded; x++) {
      const u8 *pixel = row + (x < width ? x : width - 1) * 4;
      const float r = pixel[0], g = pixel[1], b = pixel[2];
      planes[0][to + x] = 0.299f * r + 0.587f * g + 0.114f * b - 128.0f;
      planes[1][to + x] = -0.168735892f * r - 0.331264108f * g + 0.5f * b;
      planes[2][to + x] = 0.5f * r - 0.418687589f * g - 0.081312411f * b;
    }
  }
  if (across * down > 1) {
    const float share = 1.0f / (across * down);
    for (int c = 1; c < COMPONENTS; c++) {
      float *plane = planes[c];
      /* In its own place: the target never runs ahead of what is still to be read. */
      for (int y = 0; y < 8; y++)
        for (int x = 0; x < padded / across; x++) {
          float sum = 0;
          for (int v = 0; v < down; v++)
            for (int h = 0; h < across; h++) sum += plane[(y * down + v) * padded + x * across + h];
          plane[y * padded + x] = sum * share;
        }
    }
  }
  for (int left = 0; left < padded; left += 8 * across) {
    for (int v = 0; v < down; v++)
      for (int h = 0; h < across; h++) block(0, planes[0] + v * 8 * padded + left + h * 8, padded);
    for (int c = 1; c < COMPONENTS; c++) block(c, planes[c] + left / across, padded);
  }
  return written;
}

/* The shortest codes for what was counted, none longer than 16 bits (T.81, K.2). */
static void shorten(int table) {
  u32 *count = often[table];
  int size[257], next[257], number[33];
  for (int i = 0; i < 257; i++) size[i] = 0, next[i] = -1;
  for (int i = 0; i < 33; i++) number[i] = 0;
  /* One that nobody uses gets the code of only ones, which is not allowed. */
  count[256] = 1;
  for (;;) {
    int first = -1, second = -1;
    for (int i = 0; i < 257; i++) {
      if (count[i] == 0) continue;
      if (first < 0 || count[i] <= count[first]) second = first, first = i;
      else if (second < 0 || count[i] <= count[second]) second = i;
    }
    if (second < 0) break;
    count[first] += count[second];
    count[second] = 0;
    for (size[first]++; next[first] >= 0; size[first]++) first = next[first];
    next[first] = second;
    for (size[second]++; next[second] >= 0; size[second]++) second = next[second];
  }
  for (int i = 0; i < 257; i++)
    if (size[i] > 0) number[size[i] > 32 ? 32 : size[i]]++;
  for (int i = 32; i > 16; i--)
    while (number[i] > 0) {
      int shorter = i - 2;
      while (number[shorter] == 0) shorter--;
      number[i] -= 2;
      number[i - 1]++;
      number[shorter + 1] += 2;
      number[shorter]--;
    }
  int longest = 16;
  while (number[longest] == 0) longest--;
  number[longest]--;
  for (int i = 0; i < 16; i++) lists[table][i] = (u8)number[i + 1];
  int at = 16;
  for (int length = 1; length < 257; length++)
    for (int i = 0; i < 256; i++)
      if (size[i] == length) lists[table][at++] = (u8)i;
  u32 code = 0;
  at = 16;
  for (int length = 1; length <= 16; length++) {
    for (int i = 0; i < number[length]; i++) {
      const u8 value = lists[table][at++];
      codes[table][value] = code++;
      lengths[table][value] = (u8)length;
    }
    code <<= 1;
  }
}

/* Ends the counting. A part of the rows is enough, as every symbol there can be gets a code. */
EXPORT(counted) void counted(void) {
  for (int table = 0; table < 4; table++) {
    if (table % 2 == 0) {
      for (int size = 0; size < 12; size++) often[table][size]++;
    } else {
      often[table][0]++;
      often[table][0xf0]++;
      for (int zeros = 0; zeros < 16; zeros++)
        for (int size = 1; size < 11; size++) often[table][zeros << 4 | size]++;
    }
    shorten(table);
  }
  for (int c = 0; c < COMPONENTS; c++) before[c] = 0;
  isCounting = 0;
}

/* The last bits, filled with ones. */
EXPORT(end) u32 end(void) {
  written = 0;
  if (waiting > 0) put((1u << (8 - waiting)) - 1, 8 - waiting);
  return written;
}
