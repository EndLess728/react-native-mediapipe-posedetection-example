import React from 'react';
import { KnownPoseLandmarkConnections } from 'react-native-mediapipe-posedetection';
import Svg, { Circle, Line } from 'react-native-svg';
import { StyleSheet } from 'react-native-unistyles';

import { SKELETON_COLORS, VISIBILITY_THRESHOLD } from '../constants';

export interface OverlayPoint {
  x: number;
  y: number;
  visibility: number;
}

interface SkeletonOverlayProps {
  /** One array of 33 points per detected person, already in view coordinates. */
  people: OverlayPoint[][];
  /** Landmark indices drawn in the "active" color (the joints being counted). */
  highlight?: readonly number[];
  jointRadius?: number;
  strokeWidth?: number;
}

const isVisible = (p: OverlayPoint | undefined): p is OverlayPoint =>
  !!p && p.visibility > VISIBILITY_THRESHOLD;

export function SkeletonOverlay({
  people,
  highlight = [],
  jointRadius = 5,
  strokeWidth = 3,
}: SkeletonOverlayProps) {
  return (
    <Svg pointerEvents="none" style={styles.overlay}>
      {people.map((points, person) => (
        <React.Fragment key={person}>
          {KnownPoseLandmarkConnections.map(([a, b]) => {
            const p1 = points[a];
            const p2 = points[b];
            if (!isVisible(p1) || !isVisible(p2)) return null;
            return (
              <Line
                key={`${a}-${b}`}
                stroke={SKELETON_COLORS.bone}
                strokeLinecap="round"
                strokeWidth={strokeWidth}
                x1={p1.x}
                x2={p2.x}
                y1={p1.y}
                y2={p2.y}
              />
            );
          })}
          {points.map((p, i) =>
            isVisible(p) ? (
              <Circle
                key={i}
                cx={p.x}
                cy={p.y}
                fill={highlight.includes(i) ? SKELETON_COLORS.jointActive : SKELETON_COLORS.joint}
                r={highlight.includes(i) ? jointRadius * 1.6 : jointRadius}
              />
            ) : null,
          )}
        </React.Fragment>
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create(() => ({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
}));
