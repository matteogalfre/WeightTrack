import { useMemo, useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { tr } from '@/constants/i18n';
import { police, useTheme } from '@/constants/theme';
import { dateCourte, nombre } from '@/lib/format';

export type Point = { t: number; v: number };

/** Chemin lissé (Catmull-Rom → Bézier) qui passe par tous les points sans dépasser entre eux. */
function chemin(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return '';
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const k = 0.18;
    const c1x = p1.x + (p2.x - p0.x) * k;
    let c1y = p1.y + (p2.y - p0.y) * k;
    const c2x = p2.x - (p3.x - p1.x) * k;
    let c2y = p2.y - (p3.y - p1.y) * k;
    // pas de bosse au-delà des deux points voisins
    const bas = Math.max(p1.y, p2.y);
    const haut = Math.min(p1.y, p2.y);
    c1y = Math.min(bas, Math.max(haut, c1y));
    c2y = Math.min(bas, Math.max(haut, c2y));
    d += ` C${c1x},${c1y} ${c2x},${c2y} ${p2.x},${p2.y}`;
  }
  return d;
}

/**
 * Courbe d'évolution. Glisser le doigt dessus affiche la valeur et la date du point le plus proche.
 * `mini` : petite courbe sans axes ni interaction, pour les cartes.
 */
export function Courbe({ points, couleur, unite, cible, hauteur = 220, mini }: {
  points: Point[]; couleur?: string; unite: string; cible?: number; hauteur?: number; mini?: boolean;
}) {
  const { c } = useTheme();
  const col = couleur ?? c.accent;
  const [largeur, setLargeur] = useState(0);
  const [touche, setTouche] = useState<number | null>(null);
  const idRef = useRef(`g${Math.random().toString(36).slice(2, 8)}`);

  const marge = mini ? { g: 2, d: 2, h: 6, b: 6 } : { g: 40, d: 12, h: 16, b: 26 };
  const W = Math.max(0, largeur - marge.g - marge.d);
  const H = hauteur - marge.h - marge.b;

  const calc = useMemo(() => {
    if (points.length === 0 || W <= 0) return null;
    const vs = points.map((p) => p.v).concat(!mini && cible !== undefined ? [cible] : []);
    let min = Math.min(...vs);
    let max = Math.max(...vs);
    const ecart = Math.max(max - min, mini ? 0.5 : 1);
    min -= ecart * 0.15;
    max += ecart * 0.15;
    const t0 = points[0].t;
    const t1 = points[points.length - 1].t;
    const x = (t: number) => marge.g + (t1 === t0 ? W / 2 : ((t - t0) / (t1 - t0)) * W);
    const y = (v: number) => marge.h + (1 - (v - min) / (max - min)) * H;
    const pts = points.map((p) => ({ x: x(p.t), y: y(p.v) }));
    const ligne = chemin(pts);
    const aire = pts.length > 1 ? `${ligne} L${pts[pts.length - 1].x},${marge.h + H} L${pts[0].x},${marge.h + H} Z` : '';
    const graduations = [0, 0.5, 1].map((f) => min + (max - min) * (1 - f));
    return { pts, ligne, aire, y, graduations, min, max };
  }, [points, W, H, cible, mini, marge.g, marge.h]);

  const plusProche = (px: number) => {
    if (!calc) return null;
    let best = 0;
    calc.pts.forEach((p, i) => {
      if (Math.abs(p.x - px) < Math.abs(calc.pts[best].x - px)) best = i;
    });
    return best;
  };

  const geste = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !mini,
        onMoveShouldSetPanResponder: (_, g) => !mini && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => setTouche(plusProche(e.nativeEvent.locationX)),
        onPanResponderMove: (e) => setTouche(plusProche(e.nativeEvent.locationX)),
        onPanResponderRelease: () => setTouche(null),
        onPanResponderTerminate: () => setTouche(null),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calc, mini],
  );

  const sel = touche !== null && calc ? { p: calc.pts[touche], d: points[touche] } : null;

  return (
    <View onLayout={(e) => setLargeur(e.nativeEvent.layout.width)} style={{ height: hauteur }} {...geste.panHandlers}>
      {calc && (
        <Svg width={largeur} height={hauteur}>
          <Defs>
            <LinearGradient id={idRef.current} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={col} stopOpacity={mini ? 0.25 : 0.3} />
              <Stop offset="1" stopColor={col} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {!mini &&
            calc.graduations.map((v, i) => {
              const yy = calc.y(v);
              return (
                <Line key={i} x1={marge.g} x2={largeur - marge.d} y1={yy} y2={yy} stroke={c.ligne} strokeWidth={1} strokeDasharray={i === 1 ? '3 5' : undefined} />
              );
            })}
          {!mini &&
            calc.graduations.map((v, i) => (
              <SvgText key={`t${i}`} x={marge.g - 8} y={calc.y(v) + 4} fill={c.pale} fontSize={11} fontFamily={police.moyen} textAnchor="end">
                {nombre(v, v >= 100 ? 0 : 1)}
              </SvgText>
            ))}
          {!mini && cible !== undefined && (
            <>
              <Line x1={marge.g} x2={largeur - marge.d} y1={calc.y(cible)} y2={calc.y(cible)} stroke={c.bien} strokeWidth={1.5} strokeDasharray="6 6" />
              <SvgText x={largeur - marge.d} y={calc.y(cible) - 6} fill={c.bien} fontSize={11} fontFamily={police.demi} textAnchor="end">
                {tr('Objectif', 'Goal')}
              </SvgText>
            </>
          )}
          {calc.aire ? <Path d={calc.aire} fill={`url(#${idRef.current})`} /> : null}
          {calc.ligne ? <Path d={calc.ligne} stroke={col} strokeWidth={mini ? 2.5 : 3} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
          {calc.pts.length === 1 && <Circle cx={calc.pts[0].x} cy={calc.pts[0].y} r={5} fill={col} />}
          {!mini && calc.pts.length > 1 && (
            <Circle cx={calc.pts[calc.pts.length - 1].x} cy={calc.pts[calc.pts.length - 1].y} r={5} fill={col} stroke={c.surface} strokeWidth={2.5} />
          )}
          {mini && calc.pts.length > 1 && (
            <Circle cx={calc.pts[calc.pts.length - 1].x} cy={calc.pts[calc.pts.length - 1].y} r={3.5} fill={col} />
          )}
          {!mini && (
            <>
              <SvgText x={marge.g} y={hauteur - 6} fill={c.pale} fontSize={11} fontFamily={police.moyen}>
                {dateCourte(points[0].t)}
              </SvgText>
              {points.length > 1 && (
                <SvgText x={largeur - marge.d} y={hauteur - 6} fill={c.pale} fontSize={11} fontFamily={police.moyen} textAnchor="end">
                  {dateCourte(points[points.length - 1].t)}
                </SvgText>
              )}
            </>
          )}
          {sel && (
            <>
              <Line x1={sel.p.x} x2={sel.p.x} y1={marge.h} y2={marge.h + H} stroke={col} strokeWidth={1.5} strokeOpacity={0.5} />
              <Circle cx={sel.p.x} cy={sel.p.y} r={6.5} fill={col} stroke={c.surface} strokeWidth={3} />
            </>
          )}
        </Svg>
      )}
      {sel && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute', top: 0, left: Math.min(Math.max(sel.p.x - 60, 0), Math.max(0, largeur - 120)), width: 120,
            alignItems: 'center', backgroundColor: c.texte, borderRadius: 10, paddingVertical: 5,
          }}
        >
          <Text style={{ fontFamily: police.demi, fontSize: 14, color: c.fond }}>{`${nombre(sel.d.v)} ${unite}`}</Text>
          <Text style={{ fontFamily: police.normal, fontSize: 11, color: c.fond, opacity: 0.7 }}>{dateCourte(sel.d.t)}</Text>
        </View>
      )}
    </View>
  );
}
