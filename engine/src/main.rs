// Backgammon engine: same rules, same net input encoding and same heuristic as the game page.
// Canonical frame: side to move has positive checkers, moves 23 -> 0, home = 0..5, enters from the bar at 24-d.
use std::io::{Read, Write};

#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub struct Pos { pub p: [i8; 24], pub bar: [u8; 2], pub off: [u8; 2] } // index 0 = side to move

impl Pos {
    pub fn start() -> Pos {
        let mut p = [0i8; 24];
        p[23] = 2; p[12] = 5; p[7] = 3; p[5] = 5;
        p[0] = -2; p[11] = -5; p[16] = -3; p[18] = -5;
        Pos { p, bar: [0, 0], off: [0, 0] }
    }
    // swap sides (after the mover finishes, so the opponent becomes "side to move")
    pub fn flip(&self) -> Pos {
        let mut p = [0i8; 24];
        for i in 0..24 { p[i] = -self.p[23 - i]; }
        Pos { p, bar: [self.bar[1], self.bar[0]], off: [self.off[1], self.off[0]] }
    }
    fn all_home(&self) -> bool {
        if self.bar[0] > 0 { return false; }
        for i in 6..24 { if self.p[i] > 0 { return false; } }
        true
    }
    // apply single die move for side to move; returns None if illegal
    fn step(&self, from: i32, d: i32) -> Option<Pos> {
        let mut n = *self;
        if from == 24 {
            if self.bar[0] == 0 { return None; }
            let t = (24 - d) as usize;
            if self.p[t] < -1 { return None; }
            n.bar[0] -= 1;
            if n.p[t] == -1 { n.p[t] = 0; n.bar[1] += 1; }
            n.p[t] += 1;
            return Some(n);
        }
        let f = from as usize;
        if self.p[f] <= 0 { return None; }
        let t = from - d;
        if t >= 0 {
            let t = t as usize;
            if self.p[t] < -1 { return None; }
            n.p[f] -= 1;
            if n.p[t] == -1 { n.p[t] = 0; n.bar[1] += 1; }
            n.p[t] += 1;
            Some(n)
        } else {
            if !self.all_home() { return None; }
            let dist = from + 1;
            if d > dist {
                for j in (from + 1)..6 { if self.p[j as usize] > 0 { return None; } }
            }
            n.p[f] -= 1; n.off[0] += 1;
            Some(n)
        }
    }
    fn single_moves(&self, d: i32, out: &mut Vec<Pos>) {
        if self.bar[0] > 0 { if let Some(n) = self.step(24, d) { out.push(n); } return; }
        for i in 0..24 { if self.p[i] > 0 { if let Some(n) = self.step(i as i32, d) { out.push(n); } } }
    }
    pub fn won(&self) -> bool { self.off[0] == 15 }
}

// all distinct final positions for a roll (not flipped). Empty vec never: returns [self] when no move.
pub fn gen_turns(s: &Pos, a: i32, b: i32) -> Vec<Pos> {
    let mut best: Vec<(Pos, usize, i32)> = Vec::new(); // pos, dice used, biggest single die (for 1-die case)
    let mut maxu = 0usize;
    fn rec(s: &Pos, dice: &[i32], used: usize, first: i32, acc: &mut Vec<(Pos, usize, i32)>, maxu: &mut usize) {
        if dice.is_empty() || s.won() { if used >= *maxu { *maxu = used; acc.push((*s, used, first)); } return; }
        let mut v = Vec::with_capacity(16);
        s.single_moves(dice[0], &mut v);
        if v.is_empty() { if used >= *maxu { *maxu = used; acc.push((*s, used, first)); } return; }
        for n in v { rec(&n, &dice[1..], used + 1, if used == 0 { dice[0] } else { first }, acc, maxu); }
    }
    if a == b {
        rec(s, &[a, a, a, a], 0, 0, &mut best, &mut maxu);
    } else {
        rec(s, &[a, b], 0, 0, &mut best, &mut maxu);
        rec(s, &[b, a], 0, 0, &mut best, &mut maxu);
    }
    let mut res: Vec<(Pos, usize, i32)> = best.into_iter().filter(|x| x.1 == maxu).collect();
    if maxu == 1 && a != b {
        let big = a.max(b);
        if res.iter().any(|x| x.2 == big) { res.retain(|x| x.2 == big); }
    }
    let mut out: Vec<Pos> = Vec::with_capacity(res.len());
    let mut seen = std::collections::HashSet::new();
    for (p, _, _) in res { if seen.insert(p) { out.push(p); } }
    out
}

pub fn pips(s: &Pos) -> (i32, i32) {
    let mut pm = s.bar[0] as i32 * 25; let mut po = s.bar[1] as i32 * 25;
    for i in 0..24 { let x = s.p[i] as i32; if x > 0 { pm += x * (i as i32 + 1); } else if x < 0 { po += -x * (24 - i as i32); } }
    (pm, po)
}
pub fn contact(s: &Pos) -> bool {
    let mut mw = if s.bar[0] > 0 { 24 } else { -1 }; let mut mb = if s.bar[1] > 0 { -1 } else { 99 };
    for i in 0..24 { if s.p[i] > 0 && i as i32 > mw { mw = i as i32; } if s.p[i] < 0 && (i as i32) < mb { mb = i as i32; } }
    mw > mb
}

// ---------- one-sided bear-off distributions (exact number-of-rolls distribution, moves chosen to minimise the mean) ----------
pub const BOL: usize = 32;
thread_local! { static BO: std::cell::RefCell<std::collections::HashMap<u32, [f32; BOL]>> = std::cell::RefCell::new(std::collections::HashMap::new()); }
pub static mut USE_BO: bool = false;
fn bo_key(c: &[u8; 6]) -> u32 { let mut k = 0u32; for i in 0..6 { k = k * 16 + c[i] as u32; } k }
pub fn bo_dist(c: [u8; 6]) -> [f32; BOL] {
    let k = bo_key(&c);
    if let Some(d) = BO.with(|m| m.borrow().get(&k).copied()) { return d; }
    let mut d = [0.0f32; BOL];
    if c.iter().all(|&x| x == 0) { d[0] = 1.0; } else {
        let tot: u8 = c.iter().sum();
        let mut p = [0i8; 24]; for i in 0..6 { p[i] = c[i] as i8; }
        let pos = Pos { p, bar: [0, 0], off: [15 - tot, 0] };
        for &(a, b, w) in ROLLS.iter() {
            let ts = gen_turns(&pos, a, b);
            let mut best = [0.0f32; BOL]; let mut bm = f32::MAX;
            for t in ts.iter() {
                let mut cc = [0u8; 6]; for i in 0..6 { cc[i] = t.p[i] as u8; }
                let dd = bo_dist(cc); let m: f32 = dd.iter().enumerate().map(|(i, x)| i as f32 * x).sum();
                if m < bm { bm = m; best = dd; }
            }
            for n in 1..BOL { d[n] += w * best[n - 1]; }
        }
    }
    BO.with(|m| m.borrow_mut().insert(k, d));
    d
}
pub fn is_bearoff(s: &Pos) -> bool {
    if s.bar[0] > 0 || s.bar[1] > 0 { return false; }
    for i in 6..24 { if s.p[i] > 0 { return false; } }
    for i in 0..18 { if s.p[i] < 0 { return false; } }
    true
}
// P(side to move wins) in a bear-off position
pub fn bo_win(s: &Pos) -> f32 {
    let mut a = [0u8; 6]; let mut b = [0u8; 6];
    for i in 0..6 { a[i] = s.p[i].max(0) as u8; b[i] = (-s.p[23 - i]).max(0) as u8; }
    let dm = bo_dist(a); let dop = bo_dist(b);
    let mut cdf = [0.0f32; BOL]; let mut acc = 0.0; for n in 0..BOL { acc += dop[n]; cdf[n] = acc; }
    let mut w = 0.0; for n in 1..BOL { w += dm[n] * (1.0 - cdf[n - 1]); }
    w
}

// ---------- network ----------
pub const NIN: usize = 199;
pub const NINF: usize = 207; // with the extra features
pub const NINF2: usize = 211; // + escapes and blot counts
impl Net {
    // a featured net that starts out exactly like the given plain one (new inputs have zero weight)
    // add inputs up to `to` (zero weights) and/or hidden units up to `h2` (zero output weights): same function
    pub fn grow(&self, to: usize, h2: usize, seed: u64) -> Net {
        let mut r = Rng(seed); let h = self.h;
        let mut w1 = vec![0.0f32; to * h2];
        for i in 0..to { for j in 0..h2 {
            w1[i * h2 + j] = if j < h && i < self.nin { self.w1[i * h + j] } else if j >= h { (r.f() as f32 - 0.5) * 0.1 } else { 0.0 };
        } }
        let mut b1 = self.b1.clone(); b1.resize(h2, 0.0);
        let mut w2 = self.w2.clone(); w2.resize(h2, 0.0);
        Net { nin: to, h: h2, w1, b1, w2, b2: self.b2 }
    }
    pub fn widen(&self) -> Net { let mut w1 = self.w1.clone(); w1.extend(std::iter::repeat(0.0).take((NINF - NIN) * self.h)); Net { nin: NINF, h: self.h, w1, b1: self.b1.clone(), w2: self.w2.clone(), b2: self.b2 } }
}
// rolls (of 36) with which the side to move hits at least one opposing blot
pub fn hit_rolls(c: &Pos) -> i32 {
    let blot = |t: i32| t >= 0 && t < 24 && c.p[t as usize] == -1;
    let open = |t: i32| t >= 0 && t < 24 && c.p[t as usize] >= -1;
    let mut cnt = 0;
    for a in 1..=6 { for b in 1..=6 {
        let mut hit = false;
        if c.bar[0] > 0 {
            // must enter first; hits on the entry point, then (one on the bar) the same checker or any checker with the other die
            for &(d1, d2) in [(a, b), (b, a)].iter() {
                let e = 24 - d1; if !open(e) { continue; }
                if blot(e) { hit = true; break; }
                if c.bar[0] == 1 || (a == b && c.bar[0] <= 2) {
                    if blot(e - d2) && open(e - d2) { hit = true; break; }
                    if c.bar[0] == 1 { for i in 0..24 { if c.p[i] > 0 && blot(i as i32 - d2) { hit = true; break; } } }
                    if hit { break; }
                }
            }
        } else {
            for i in 0..24 {
                if c.p[i] <= 0 { continue; }
                let i = i as i32;
                if a == b {
                    let mut t = i; for _ in 0..4 { t -= a; if !open(t) { break; } if blot(t) { hit = true; break; } }
                } else {
                    if blot(i - a) || blot(i - b) { hit = true; }
                    else if (open(i - a) || open(i - b)) && blot(i - a - b) { hit = true; }
                }
                if hit { break; }
            }
        }
        if hit { cnt += 1; }
    } }
    cnt
}
fn longest_prime(c: &Pos) -> i32 { let mut best = 0; let mut run = 0; for i in 0..24 { if c.p[i] >= 2 { run += 1; if run > best { best = run; } } else { run = 0; } } best }
fn home_points(c: &Pos) -> i32 { (0..6).filter(|&i| c.p[i] >= 2).count() as i32 }
// opposing points (made) in the 6 points in front of my rearmost checker
fn blockade(c: &Pos) -> i32 {
    let back = if c.bar[0] > 0 { 24 } else { match (0..24).rev().find(|&i| c.p[i] > 0) { Some(i) => i as i32, None => return 0 } };
    let mut n = 0; for t in (back - 6).max(0)..back { if c.p[t as usize] <= -2 { n += 1; } } n
}
// rolls (of 36) with which my rearmost checker can get past every opposing made point (lands beyond the last one)
pub fn escapes(c: &Pos) -> i32 {
    let back: i32 = if c.bar[0] > 0 { 24 } else { match (0..24).rev().find(|&i| c.p[i] > 0) { Some(i) => i as i32, None => return 36 } };
    // the opposing made point furthest along my way (lowest index below back)
    let mut lowest = -1; for t in 0..back.min(24) { if c.p[t as usize] <= -2 { lowest = t; break; } }
    if lowest < 0 { return 36; }
    let open = |t: i32| t >= 0 && t < 24 && c.p[t as usize] >= -1;
    let mut cnt = 0;
    for a in 1..=6 { for b in 1..=6 {
        let mut ok = false;
        if a == b { let mut t = back; for _ in 0..4 { t -= a; if t < 0 || !open(t) { break; } if t < lowest { ok = true; break; } } }
        else {
            for &(d1, d2) in [(a, b), (b, a)].iter() {
                let t1 = back - d1; if t1 >= 0 && open(t1) { if t1 < lowest { ok = true; break; } let t2 = t1 - d2; if t2 >= 0 && open(t2) && t2 < lowest { ok = true; break; } }
            }
        }
        if ok { cnt += 1; }
    } }
    cnt
}
fn blots(c: &Pos) -> i32 { (0..24).filter(|&i| c.p[i] == 1).count() as i32 }
pub fn features(c: &Pos, out: &mut Vec<(usize, f32)>) {
    let f = c.flip();
    out.push((199, hit_rolls(c) as f32 / 36.0)); out.push((200, hit_rolls(&f) as f32 / 36.0));
    out.push((201, longest_prime(c) as f32 / 6.0)); out.push((202, longest_prime(&f) as f32 / 6.0));
    out.push((203, home_points(c) as f32 / 6.0)); out.push((204, home_points(&f) as f32 / 6.0));
    out.push((205, blockade(c) as f32 / 6.0)); out.push((206, blockade(&f) as f32 / 6.0));
}
#[derive(Clone)]
pub struct Net { pub nin: usize, pub h: usize, pub w1: Vec<f32>, pub b1: Vec<f32>, pub w2: Vec<f32>, pub b2: f32 }
impl Net {
    pub fn new(h: usize, seed: u64) -> Net {
        let mut r = Rng(seed);
        let w1 = (0..NIN * h).map(|_| (r.f() as f32 - 0.5) * 0.2).collect();
        let w2 = (0..h).map(|_| (r.f() as f32 - 0.5) * 0.2).collect();
        Net { nin: NIN, h, w1, b1: vec![0.0; h], w2, b2: 0.0 }
    }
    pub fn load(path: &str) -> Net {
        let mut b = Vec::new(); std::fs::File::open(path).unwrap().read_to_end(&mut b).unwrap();
        let u = |o: usize| u32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]);
        let f = |o: usize| f32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]);
        let nin = u(0) as usize; assert!(nin == NIN || nin == NINF || nin == NINF2); let h = u(4) as usize;
        let mut o = 8; let mut rd = |n: usize| { let v: Vec<f32> = (0..n).map(|i| f(o + 4 * i)).collect(); o += 4 * n; v };
        let w1 = rd(nin * h); let b1 = rd(h); let w2 = rd(h); let b2 = rd(1)[0];
        Net { nin, h, w1, b1, w2, b2 }
    }
    pub fn save(&self, path: &str) {
        let mut b: Vec<u8> = Vec::new();
        b.extend((self.nin as u32).to_le_bytes()); b.extend((self.h as u32).to_le_bytes());
        for v in self.w1.iter().chain(self.b1.iter()).chain(self.w2.iter()) { b.extend(v.to_le_bytes()); }
        b.extend(self.b2.to_le_bytes());
        let tmp = format!("{}.tmp", path);
        std::fs::File::create(&tmp).unwrap().write_all(&b).unwrap();
        std::fs::rename(&tmp, path).unwrap();
    }
}
// sparse inputs, exactly like nnV in the page
pub fn inputs(c: &Pos, out: &mut Vec<(usize, f32)>) {
    out.clear();
    let (mut pm, mut po) = (c.bar[0] as i32 * 25, c.bar[1] as i32 * 25);
    let mut mw = if c.bar[0] > 0 { 24 } else { -1 }; let mut mb = if c.bar[1] > 0 { -1 } else { 99 };
    for i in 0..24 {
        let x = c.p[i] as i32; if x == 0 { continue; }
        let (m, base) = if x > 0 { pm += x * (i as i32 + 1); if i as i32 > mw { mw = i as i32; } (x, i * 8) } else { po += -x * (24 - i as i32); if (i as i32) < mb { mb = i as i32; } (-x, i * 8 + 4) };
        out.push((base, 1.0)); if m >= 2 { out.push((base + 1, 1.0)); } if m >= 3 { out.push((base + 2, 1.0)); } if m > 3 { out.push((base + 3, (m - 3) as f32 / 2.0)); }
    }
    if c.bar[0] > 0 { out.push((192, c.bar[0] as f32 / 2.0)); }
    if c.bar[1] > 0 { out.push((193, c.bar[1] as f32 / 2.0)); }
    if c.off[0] > 0 { out.push((194, c.off[0] as f32 / 15.0)); }
    if c.off[1] > 0 { out.push((195, c.off[1] as f32 / 15.0)); }
    out.push((196, pm as f32 / 200.0)); out.push((197, po as f32 / 200.0));
    if mw > mb { out.push((198, 1.0)); }
}
pub fn inputs_n(n: &Net, c: &Pos, out: &mut Vec<(usize, f32)>) {
    inputs(c, out);
    if n.nin >= NINF { features(c, out); }
    if n.nin >= NINF2 { let f = c.flip(); out.push((207, escapes(c) as f32 / 36.0)); out.push((208, escapes(&f) as f32 / 36.0)); out.push((209, blots(c) as f32 / 8.0)); out.push((210, blots(&f) as f32 / 8.0)); }
}
#[inline] fn sig(x: f32) -> f32 { 1.0 / (1.0 + (-x).exp()) }
pub struct Ev { inp: Vec<(usize, f32)>, hid: Vec<f32>, pub evals: u64, pub bo: bool }
impl Ev {
    pub fn new(h: usize) -> Ev { Ev { inp: Vec::with_capacity(128), hid: vec![0.0; h], evals: 0, bo: unsafe { USE_BO } } }
    // P(side to move in c wins)
    pub fn v(&mut self, n: &Net, c: &Pos) -> f32 {
        self.evals += 1;
        inputs_n(n, c, &mut self.inp);
        let h = n.h; self.hid.copy_from_slice(&n.b1);
        for &(i, v) in self.inp.iter() { let r = &n.w1[i * h..i * h + h]; for j in 0..h { self.hid[j] += v * r[j]; } }
        let mut o = n.b2; for j in 0..h { o += n.w2[j] * sig(self.hid[j]); }
        sig(o)
    }
    // P(mover wins) after the mover ended the turn in position s (unflipped)
    pub fn after(&mut self, n: &Net, s: &Pos) -> f32 {
        if s.won() { return 1.0; }
        let f = s.flip();
        if self.bo && is_bearoff(&f) { return 1.0 - bo_win(&f); }
        1.0 - self.v(n, &f)
    }
}

// ---------- heuristic of the page ("hard") ----------
pub fn heur(s: &Pos) -> f64 {
    let (pm, po) = pips(s);
    let mut sc = (po - pm) as f64;
    sc += (s.bar[1] as f64 - s.bar[0] as f64) * 18.0;
    sc += (s.off[0] as f64 - s.off[1] as f64) * 14.0;
    if !contact(s) { return sc; }
    for i in 0..24 {
        let c = s.p[i];
        let dmine = i as f64 + 1.0;
        if c >= 2 { sc += 3.0; if dmine <= 6.0 { sc += 2.0; } if i == 3 || i == 4 || i == 6 { sc += 2.0; } }
        else if c == 1 {
            let mut near = 0.0;
            if s.bar[1] > 0 { let dist = 24 - i as i32; if dist <= 11 { near += s.bar[1] as f64 * 2.0; } }
            for j in 0..24 { if s.p[j] < 0 { let d = i as i32 - j as i32; if d >= 1 && d <= 11 { near += if d <= 6 { 2.0 } else { 1.0 }; } } }
            sc -= if near > 0.0 { (4.0 + near * 2.0) + (25.0 - dmine) * 0.4 } else { 0.5 };
        }
    }
    sc
}

pub struct Rng(pub u64);
impl Rng {
    pub fn next(&mut self) -> u64 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17; self.0 }
    pub fn f(&mut self) -> f64 { (self.next() >> 11) as f64 / (1u64 << 53) as f64 }
    pub fn die(&mut self) -> i32 { (self.next() % 6) as i32 + 1 }
}

pub const ROLLS: [(i32, i32, f32); 21] = {
    let mut r = [(0, 0, 0.0f32); 21]; let mut k = 0; let mut a = 1;
    while a <= 6 { let mut b = a; while b <= 6 { r[k] = (a, b, if a == b { 1.0 / 36.0 } else { 2.0 / 36.0 }); k += 1; b += 1; } a += 1; }
    r
};

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Pl { Random, Easy, Hard, Net1, Net2(usize), Eng, EngK(usize, usize) }
pub fn pl_parse(s: &str) -> Pl {
    match s { "random" => Pl::Random, "easy" => Pl::Easy, "hard" => Pl::Hard, "net1" => Pl::Net1, "eng" => Pl::Eng,
        _ if s.starts_with("eng") && s.contains('x') => { let v: Vec<usize> = s[3..].split('x').map(|x| x.parse().unwrap()).collect(); Pl::EngK(v[0], v[1]) },
        _ if s.starts_with("net2") => Pl::Net2(s[4..].parse().unwrap_or(6)), _ => panic!("player {}", s) }
}
pub fn choose(pl: Pl, net: &Net, ev: &mut Ev, rng: &mut Rng, turns: &[Pos]) -> usize {
    if turns.len() == 1 { return 0; }
    match pl {
        Pl::Random => (rng.next() % turns.len() as u64) as usize,
        Pl::Hard | Pl::Easy => {
            if pl == Pl::Easy && rng.f() < 0.55 { return (rng.next() % turns.len() as u64) as usize; }
            let mut bi = 0; let mut bv = f64::MIN;
            for (i, t) in turns.iter().enumerate() { let v = heur(t); if v > bv { bv = v; bi = i; } }
            bi
        }
        Pl::Net1 => { let mut bi = 0; let mut bv = -1.0; for (i, t) in turns.iter().enumerate() { let v = ev.after(net, t); if v > bv { bv = v; bi = i; } } bi }
        Pl::Net2(k) => net2(net, ev, turns, k).0,
        Pl::Eng => eng(net, ev, turns, 8, 4),
        Pl::EngK(a, b) => eng(net, ev, turns, a, b),
    }
}
// the page's nnTwoPlyBest
pub fn net2(net: &Net, ev: &mut Ev, turns: &[Pos], k: usize) -> (usize, f32) {
    let vals: Vec<f32> = turns.iter().map(|t| ev.after(net, t)).collect();
    let mut order: Vec<usize> = (0..turns.len()).collect();
    order.sort_by(|&x, &y| vals[y].partial_cmp(&vals[x]).unwrap());
    if turns.len() == 1 || k <= 1 { return (order[0], vals[order[0]]); }
    let mut bi = order[0]; let mut bv = -1.0f32;
    for &i in order.iter().take(k) {
        let t = &turns[i];
        if t.won() { return (i, 1.0); }
        let o = t.flip(); let mut e = 0.0f32;
        for &(a, b, w) in ROLLS.iter() {
            let rep = gen_turns(&o, a, b);
            let mut best = -1.0f32; for u in rep.iter() { let v = ev.after(net, u); if v > best { best = v; } }
            e += w * best;
        }
        let v = 1.0 - e; if v > bv { bv = v; bi = i; }
    }
    (bi, bv)
}

// the page's engAnalyse(deep): top 8 by 1-ply get N2, the top 4 of those get N3
fn opp_best(net: &Net, ev: &mut Ev, s: &Pos) -> Vec<(f32, Pos, f32)> { // s: my move done (unflipped). returns (w, opp-after pos (opp frame unflipped), my win prob)
    let o = s.flip(); let mut out = Vec::with_capacity(21);
    for &(a, b, w) in ROLLS.iter() {
        let ts = gen_turns(&o, a, b); let mut bv = -1.0f32; let mut bs = o;
        for u in ts.iter() { let v = ev.after(net, u); if v > bv { bv = v; bs = *u; } }
        out.push((w, bs, 1.0 - bv));
    }
    out
}
pub fn n2(net: &Net, ev: &mut Ev, s: &Pos) -> f32 { if s.won() { return 1.0; } let mut e = 0.0; for (w, os, v) in opp_best(net, ev, s) { e += w * if os.won() { 0.0 } else { v }; } e }
pub fn n3(net: &Net, ev: &mut Ev, s: &Pos) -> f32 {
    if s.won() { return 1.0; }
    let mut e = 0.0;
    for (w, os, _) in opp_best(net, ev, s) {
        if os.won() { continue; }
        let me = os.flip(); let mut acc = 0.0;
        for &(a, b, w2) in ROLLS.iter() {
            let ts = gen_turns(&me, a, b); let mut bv = -1.0f32;
            for u in ts.iter() { let v = ev.after(net, u); if v > bv { bv = v; } }
            acc += w2 * bv;
        }
        e += w * acc;
    }
    e
}
pub fn eng(net: &Net, ev: &mut Ev, turns: &[Pos], k2: usize, k3: usize) -> usize {
    if turns.len() == 1 { return 0; }
    let v1: Vec<f32> = turns.iter().map(|t| ev.after(net, t)).collect();
    let mut o1: Vec<usize> = (0..turns.len()).collect(); o1.sort_by(|&x, &y| v1[y].partial_cmp(&v1[x]).unwrap());
    let mut c2: Vec<(usize, f32)> = o1.iter().take(k2).map(|&i| (i, n2(net, ev, &turns[i]))).collect();
    c2.sort_by(|x, y| y.1.partial_cmp(&x.1).unwrap());
    if k3 == 0 { return c2[0].0; }
    let mut bi = c2[0].0; let mut bv = -1.0;
    for &(i, _) in c2.iter().take(k3) { let v = n3(net, ev, &turns[i]); if v > bv { bv = v; bi = i; } }
    bi
}
// gradient of V wrt weights accumulates into g (scaled by k); returns V
fn forward(n: &Net, c: &Pos, inp: &mut Vec<(usize, f32)>, hs: &mut Vec<f32>) -> f32 {
    inputs_n(n, c, inp); let h = n.h; hs.copy_from_slice(&n.b1);
    for &(i, v) in inp.iter() { let r = &n.w1[i * h..i * h + h]; for j in 0..h { hs[j] += v * r[j]; } }
    let mut o = n.b2; for j in 0..h { hs[j] = sig(hs[j]); o += n.w2[j] * hs[j]; }
    sig(o)
}
// TD(lambda), fixed perspective of the player who moved first, alternating sign handled by U = V or 1-V
pub fn td_train(n: &mut Net, games: u64, out: &str) {
    let h = n.h; let lam = 0.7f32; let mut rng = Rng(98765);
    let mut inp = Vec::new(); let mut hs = vec![0.0; h]; let mut ev = Ev::new(h);
    let mut e1 = vec![0.0f32; n.nin * h]; let mut eb1 = vec![0.0f32; h]; let mut e2 = vec![0.0f32; h]; let mut eb2 = 0.0f32;
    let t0 = std::time::Instant::now();
    for g in 0..games {
        let alpha = if g < 200000 { 0.1 } else if g < 1000000 { 0.05 } else { 0.02 } as f32;
        e1.iter_mut().for_each(|x| *x = 0.0); eb1.iter_mut().for_each(|x| *x = 0.0); e2.iter_mut().for_each(|x| *x = 0.0); eb2 = 0.0;
        let mut s = Pos::start(); let mut side = 0usize; // side to move; perspective = player 0
        let mut prev: Option<f32> = None;
        loop {
            // value of s for player 0
            let v = forward(n, &s, &mut inp, &mut hs);
            let (u, sg) = if side == 0 { (v, 1.0f32) } else { (1.0 - v, -1.0f32) };
            if let Some(pu) = prev { let d = alpha * (u - pu); apply(n, &e1, &eb1, &e2, eb2, d); }
            // decay traces and add grad of U at s
            let dout = sg * v * (1.0 - v);
            for x in e1.iter_mut() { *x *= lam; } for x in eb1.iter_mut() { *x *= lam; } for x in e2.iter_mut() { *x *= lam; } eb2 *= lam;
            eb2 += dout;
            for j in 0..h { e2[j] += dout * hs[j]; let dh = dout * n.w2[j] * hs[j] * (1.0 - hs[j]); eb1[j] += dh; for &(i, x) in inp.iter() { e1[i * h + j] += dh * x; } }
            prev = Some(u);
            let (x, y) = (rng.die(), rng.die());
            let turns = gen_turns(&s, x, y);
            let i = choose(Pl::Net1, n, &mut ev, &mut rng, &turns);
            let nx = turns[i];
            if nx.won() { let fu = if side == 0 { 1.0 } else { 0.0 }; let d = alpha * (fu - prev.unwrap()); apply(n, &e1, &eb1, &e2, eb2, d); break; }
            s = nx.flip(); side ^= 1;
        }
        if (g + 1) % 20000 == 0 {
            n.save(out);
            let mut wins = 0; let mut r2 = Rng(g + 1);
            for _ in 0..2000 { if play_game([Pl::Net1, Pl::Hard], [n, n], &mut ev, &mut r2).0 == 0 { wins += 1; } }
            eprintln!("{} games {:.0}s vs-hard {:.3}", g + 1, t0.elapsed().as_secs_f64(), wins as f64 / 2000.0);
        }
    }
    n.save(out);
}
fn apply(n: &mut Net, e1: &[f32], eb1: &[f32], e2: &[f32], eb2: f32, d: f32) {
    for (w, e) in n.w1.iter_mut().zip(e1) { *w += d * e; }
    for (w, e) in n.b1.iter_mut().zip(eb1) { *w += d * e; }
    for (w, e) in n.w2.iter_mut().zip(e2) { *w += d * e; }
    n.b2 += d * eb2;
}
// data.bin: records of 28 i8 (canonical position) + f32 target P(side to move wins)
pub fn sup_train(n: &mut Net, data: &str, epochs: usize, lr0: f32, out: &str) {
    let mut b = Vec::new(); std::fs::File::open(data).unwrap().read_to_end(&mut b).unwrap();
    let rs = 32; let m = b.len() / rs;
    let mut idx: Vec<usize> = (0..m).collect(); let mut rng = Rng(4242);
    let hold = m / 50; // last 2% held out
    let h = n.h; let mut inp = Vec::new(); let mut hs = vec![0.0; h];
    let rd = |k: usize| -> (Pos, f32) {
        let o = k * rs; let mut p = [0i8; 24]; for i in 0..24 { p[i] = b[o + i] as i8; }
        (Pos { p, bar: [b[o + 24], b[o + 25]], off: [b[o + 26], b[o + 27]] }, f32::from_le_bytes([b[o + 28], b[o + 29], b[o + 30], b[o + 31]]))
    };
    let t0 = std::time::Instant::now();
    for ep in 0..epochs {
        let lr = lr0 * (1.0 - ep as f32 / epochs as f32).max(0.05);
        let tr = m - hold;
        for i in (1..tr).rev() { let j = (rng.next() % (i as u64 + 1)) as usize; idx.swap(i, j); }
        for &k in idx[..tr].iter() {
            let (c, t) = rd(k);
            let v = forward(n, &c, &mut inp, &mut hs);
            let d = lr * (t - v); // cross-entropy gradient wrt logit
            n.b2 += d;
            for j in 0..h { let dh = d * n.w2[j] * hs[j] * (1.0 - hs[j]); n.w2[j] += d * hs[j]; n.b1[j] += dh; for &(i, x) in inp.iter() { n.w1[i * h + j] += dh * x; } }
        }
        let mut se = 0.0f64; let mut ae = 0.0f64;
        for k in (m - hold)..m { let (c, t) = rd(k); let v = forward(n, &c, &mut inp, &mut hs); se += ((v - t) as f64).powi(2); ae += (v - t).abs() as f64; }
        eprintln!("epoch {} lr {:.4} holdout rmse {:.4} mae {:.4} ({:.0}s)", ep + 1, lr, (se / hold as f64).sqrt(), ae / hold as f64, t0.elapsed().as_secs_f64());
        n.save(out);
    }
}
// the page's engAnalyse(deep) loss for move mi
pub fn rate_loss(net: &Net, ev: &mut Ev, turns: &[Pos], mi: usize, k2: usize, k3: usize) -> f32 {
    let n = turns.len(); if n == 1 { return 0.0; }
    let v1: Vec<f32> = turns.iter().map(|t| ev.after(net, t)).collect();
    let mut o1: Vec<usize> = (0..n).collect(); o1.sort_by(|&x, &y| v1[y].partial_cmp(&v1[x]).unwrap());
    let mut s2: Vec<usize> = o1.iter().take(k2).copied().collect(); if !s2.contains(&mi) { s2.push(mi); }
    let mut v2: Vec<(usize, f32)> = s2.iter().map(|&i| (i, n2(net, ev, &turns[i]))).collect();
    v2.sort_by(|x, y| y.1.partial_cmp(&x.1).unwrap());
    let mut s3: Vec<usize> = v2.iter().take(k3).map(|x| x.0).collect(); if !s3.contains(&mi) { s3.push(mi); }
    let v3: Vec<(usize, f32)> = s3.iter().map(|&i| (i, n3(net, ev, &turns[i]))).collect();
    let best = v3.iter().map(|x| x.1).fold(-1.0f32, f32::max);
    let mine = v3.iter().find(|x| x.0 == mi).unwrap().1;
    (best - mine).max(0.0)
}
// play one game; returns (winner 0/1 meaning player index, gammon?)
pub fn play_game(pls: [Pl; 2], nets: [&Net; 2], ev: &mut Ev, rng: &mut Rng) -> (usize, bool) {
    let mut s = Pos::start();
    let mut turn = (rng.next() & 1) as usize;
    // opening roll like the page: first turn just rolls two dice (doubles allowed)
    loop {
        let (a, b) = (rng.die(), rng.die());
        let turns = gen_turns(&s, a, b);
        let i = choose(pls[turn], nets[turn], ev, rng, &turns);
        let n = turns[i];
        if n.won() { return (turn, n.off[1] == 0); }
        s = n.flip(); turn ^= 1;
    }
}

fn main() {
    let mut a: Vec<String> = std::env::args().collect();
    if let Some(i) = a.iter().position(|x| x == "--bo") { unsafe { USE_BO = true; } a.remove(i); }
    match a[1].as_str() {
        // bg match P1 P2 net1 net2 games seed
        "match" => {
            let p = [pl_parse(&a[2]), pl_parse(&a[3])];
            let n1 = Net::load(&a[4]); let n2 = Net::load(&a[5]);
            let games: u64 = a[6].parse().unwrap(); let seed: u64 = a[7].parse().unwrap();
            let mut rng = Rng(seed * 2654435761 + 12345); let mut ev = Ev::new(n1.h.max(n2.h));
            let (mut w, mut g, mut gl) = (0u64, 0u64, 0u64);
            let t0 = std::time::Instant::now();
            for k in 0..games {
                // alternate who is player 0 doesn't matter: start side random
                let (win, gam) = play_game(p, [&n1, &n2], &mut ev, &mut rng);
                if win == 0 { w += 1; if gam { g += 1; } } else if gam { gl += 1; }
                if (k + 1) % 100000 == 0 { eprintln!("{} games {:.1}s win {:.4}", k + 1, t0.elapsed().as_secs_f64(), w as f64 / (k + 1) as f64); }
            }
            let r = w as f64 / games as f64; let se = (r * (1.0 - r) / games as f64).sqrt();
            println!("{} vs {}: games {} win {:.4} ±{:.4} gammons won {} lost {} ({:.1}s)", a[2], a[3], games, r, 1.96 * se, g, gl, t0.elapsed().as_secs_f64());
        }
        // bg match2 spec0 spec1 games seed   (spec = policy:net[:bo]); prints win rate of spec0
        "match2" => {
            let sp: Vec<(Pl, Net, bool)> = a[2..4].iter().map(|sp| { let v: Vec<&str> = sp.split(':').collect(); (pl_parse(v[0]), Net::load(v[1]), v.len() > 2) }).collect();
            let games: u64 = a[4].parse().unwrap(); let seed: u64 = a[5].parse().unwrap();
            let mut rng = Rng(seed * 2654435761 + 99);
            let mut evs = [Ev::new(sp[0].1.h), Ev::new(sp[1].1.h)]; evs[0].bo = sp[0].2; evs[1].bo = sp[1].2;
            let (mut w, mut n) = (0u64, 0u64); let t0 = std::time::Instant::now();
            for k in 0..games {
                let mut s = Pos::start(); let mut turn = (rng.next() & 1) as usize;
                let win = loop {
                    let (x, y) = (rng.die(), rng.die());
                    let turns = gen_turns(&s, x, y);
                    let i = choose(sp[turn].0, &sp[turn].1, &mut evs[turn], &mut rng, &turns);
                    let nx = turns[i]; if nx.won() { break turn; } s = nx.flip(); turn ^= 1;
                };
                n += 1; if win == 0 { w += 1; }
                if (k + 1) % 50 == 0 { eprintln!("{} games {:.0}s win {:.4}", k + 1, t0.elapsed().as_secs_f64(), w as f64 / n as f64); }
            }
            let r = w as f64 / n as f64;
            println!("{} vs {}: games {} win {:.4} ±{:.4}", a[2], a[3], n, r, 1.96 * (r * (1.0 - r) / n as f64).sqrt());
        }
        // bg rate decin net out : for each decision and each of its 3 picks, the page's "rate my move" loss (win-% points)
        "rate" => {
            let net = Net::load(&a[3]); let mut ev = Ev::new(net.h); ev.bo = true;
            let txt = std::fs::read_to_string(&a[2]).unwrap(); let mut ls = txt.lines();
            let mut f = std::io::BufWriter::new(std::fs::File::create(&a[4]).unwrap());
            let parse = |l: &str| -> Pos { let v: Vec<i32> = l.split_whitespace().map(|x| x.parse().unwrap()).collect(); let mut p = [0i8; 24]; for i in 0..24 { p[i] = v[i] as i8; } Pos { p, bar: [v[24] as u8, v[25] as u8], off: [v[26] as u8, v[27] as u8] } };
            while let Some(h) = ls.next() {
                let hv: Vec<&str> = h.split_whitespace().collect(); let k: usize = hv[3].parse().unwrap();
                ls.next(); let turns: Vec<Pos> = (0..k).map(|_| parse(ls.next().unwrap())).collect();
                let picks: Vec<usize> = hv[4..7].iter().map(|x| x.parse().unwrap()).collect();
                let r: Vec<String> = picks.iter().map(|&m| format!("{:.4}", 100.0 * rate_loss(&net, &mut ev, &turns, m, 8, 4))).collect();
                writeln!(f, "{}", r.join(" ")).unwrap();
            }
        }
        // bg evaln net : stdin positions (mover frame, after the move) -> after, n2, n3 (with bear-off)
        "evaln" => {
            let n = Net::load(&a[2]); let mut ev = Ev::new(n.h); ev.bo = true;
            let mut s = String::new(); std::io::stdin().read_to_string(&mut s).unwrap();
            for l in s.lines() {
                let v: Vec<i32> = l.split_whitespace().map(|x| x.parse().unwrap()).collect(); if v.len() < 28 { continue; }
                let mut p = [0i8; 24]; for i in 0..24 { p[i] = v[i] as i8; }
                let pos = Pos { p, bar: [v[24] as u8, v[25] as u8], off: [v[26] as u8, v[27] as u8] };
                println!("{:.6} {:.6} {:.6}", ev.after(&n, &pos), n2(&n, &mut ev, &pos), n3(&n, &mut ev, &pos));
            }
        }
        // bg evalpos net  (reads lines of "p0..p23 bar0 bar1 off0 off1" from stdin, prints nnV)
        "evalpos" => {
            let n = Net::load(&a[2]); let mut ev = Ev::new(n.h);
            let mut s = String::new(); std::io::stdin().read_to_string(&mut s).unwrap();
            for l in s.lines() {
                let v: Vec<i32> = l.split_whitespace().map(|x| x.parse().unwrap()).collect(); if v.len() < 28 { continue; }
                let mut p = [0i8; 24]; for i in 0..24 { p[i] = v[i] as i8; }
                let pos = Pos { p, bar: [v[24] as u8, v[25] as u8], off: [v[26] as u8, v[27] as u8] };
                let (x, y) = (v.get(28).copied().unwrap_or(0), v.get(29).copied().unwrap_or(0));
                let nt = if x > 0 { gen_turns(&pos, x, y).len() } else { 0 };
                let bo = if is_bearoff(&pos) { bo_win(&pos) } else { -1.0 };
                println!("{:.6} {} {:.6}", ev.v(&n, &pos), nt, bo);
            }
        }
        // bg dump net games seed out : self-play with net1 (random 10% of moves by net2 for variety), dumps decisions with >1 candidate
        "dump" => {
            let n = Net::load(&a[2]); let games: u64 = a[3].parse().unwrap(); let seed: u64 = a[4].parse().unwrap();
            let mut f = std::io::BufWriter::new(std::fs::File::create(&a[5]).unwrap());
            let mut rng = Rng(seed * 7919 + 17); let mut ev = Ev::new(n.h);
            let wr = |f: &mut std::io::BufWriter<std::fs::File>, p: &Pos| {
                let v: Vec<String> = p.p.iter().map(|x| x.to_string()).collect();
                writeln!(f, "{} {} {} {} {}", v.join(" "), p.bar[0], p.bar[1], p.off[0], p.off[1]).unwrap();
            };
            let mut nd = 0;
            for _ in 0..games {
                let mut s = Pos::start();
                loop {
                    let (x, y) = (rng.die(), rng.die());
                    let turns = gen_turns(&s, x, y);
                    if turns.len() > 1 {
                        let c1 = choose(Pl::Net1, &n, &mut ev, &mut rng, &turns);
                        let c2 = net2(&n, &mut ev, &turns, 6).0;
                        let ch = if a.len() > 6 { eng(&n, &mut ev, &turns, 8, 4) } else { choose(Pl::Hard, &n, &mut ev, &mut rng, &turns) };
                        writeln!(f, "D {} {} {} {} {} {}", x, y, turns.len(), c1, c2, ch).unwrap();
                        wr(&mut f, &s);
                        for t in turns.iter() { wr(&mut f, t); }
                        nd += 1;
                    }
                    let i = if turns.len() > 1 { choose(Pl::Net1, &n, &mut ev, &mut rng, &turns) } else { 0 };
                    let nx = turns[i];
                    if nx.won() { break; }
                    s = nx.flip();
                }
            }
            eprintln!("decisions {}", nd);
        }
        // bg positions net games seed eps out : canonical positions (side to move) from net1 self-play with eps random moves
        "positions" => {
            let n = Net::load(&a[2]); let games: u64 = a[3].parse().unwrap(); let seed: u64 = a[4].parse().unwrap(); let eps: f64 = a[5].parse().unwrap();
            let mut f = std::io::BufWriter::new(std::fs::File::create(&a[6]).unwrap());
            let mut rng = Rng(seed * 104729 + 3); let mut ev = Ev::new(n.h); let mut np = 0u64;
            for _ in 0..games {
                let mut s = Pos::start();
                loop {
                    let v: Vec<String> = s.p.iter().map(|x| x.to_string()).collect();
                    writeln!(f, "{} {} {} {} {}", v.join(" "), s.bar[0], s.bar[1], s.off[0], s.off[1]).unwrap(); np += 1;
                    let (x, y) = (rng.die(), rng.die());
                    let turns = gen_turns(&s, x, y);
                    let i = if rng.f() < eps { (rng.next() % turns.len() as u64) as usize } else { choose(Pl::Net1, &n, &mut ev, &mut rng, &turns) };
                    let nx = turns[i]; if nx.won() { break; } s = nx.flip();
                }
            }
            eprintln!("positions {}", np);
        }
        // bg td games hidden out [resume] : TD(lambda) self-play training (restores the original trainer)
        "td" => {
            let games: u64 = a[2].parse().unwrap(); let h: usize = a[3].parse().unwrap(); let out = &a[4];
            let mut n = if a.len() > 5 { Net::load(&a[5]) } else { Net::new(h, 12345) };
            td_train(&mut n, games, out);
        }
        // bg sup net_in hidden data.bin epochs lr out : supervised training to teacher win probabilities
        "sup" => {
            let h: usize = a[3].parse().unwrap();
            let mut n = if a[2] == "new" { Net::new(h, 777) } else if let Some(x) = a[2].strip_prefix("widen:") { Net::load(x).widen() }
                else if let Some(x) = a[2].strip_prefix("grow:") { let b = Net::load(x); b.grow(NINF2, h, 31) } else { Net::load(&a[2]) };
            sup_train(&mut n, &a[4], a[5].parse().unwrap(), a[6].parse().unwrap(), &a[7]);
        }
        // bg repick decin decout spec1 spec2 spec3 ; spec = policy:net[:bo]  policy in net1|net2|eng|hard
        "repick" => {
            let specs: Vec<(Pl, Net, bool)> = a[4..7].iter().map(|sp| { let v: Vec<&str> = sp.split(':').collect(); (pl_parse(v[0]), Net::load(v[1]), v.len() > 2) }).collect();
            let txt = std::fs::read_to_string(&a[2]).unwrap(); let mut ls = txt.lines();
            let mut f = std::io::BufWriter::new(std::fs::File::create(&a[3]).unwrap());
            let mut rng = Rng(1); let lim: usize = a.get(7).map(|x| x.parse().unwrap()).unwrap_or(usize::MAX); let mut nd = 0;
            let parse = |l: &str| -> Pos { let v: Vec<i32> = l.split_whitespace().map(|x| x.parse().unwrap()).collect(); let mut p = [0i8; 24]; for i in 0..24 { p[i] = v[i] as i8; } Pos { p, bar: [v[24] as u8, v[25] as u8], off: [v[26] as u8, v[27] as u8] } };
            while let Some(h) = ls.next() {
                if nd >= lim { break; }
                let hv: Vec<&str> = h.split_whitespace().collect(); let k: usize = hv[3].parse().unwrap();
                let pl = ls.next().unwrap(); let mut cl = Vec::new(); let mut turns = Vec::new();
                for _ in 0..k { let l = ls.next().unwrap(); cl.push(l); turns.push(parse(l)); }
                let mut picks = Vec::new();
                for (pol, net, bo) in specs.iter() { let mut ev = Ev::new(net.h); ev.bo = *bo; picks.push(choose(*pol, net, &mut ev, &mut rng, &turns)); }
                writeln!(f, "D {} {} {} {} {} {}", hv[1], hv[2], k, picks[0], picks[1], picks[2]).unwrap();
                writeln!(f, "{}", pl).unwrap(); for l in cl { writeln!(f, "{}", l).unwrap(); }
                nd += 1;
            }
        }
        _ => panic!("cmd"),
    }
}
