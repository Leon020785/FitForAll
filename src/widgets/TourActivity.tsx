import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity } from 'expo-widgets';

/**
 * Live Activity på låseskærmen og i Dynamic Island, mens en GPS-tur optages (kun iPhone).
 * Komponenten kører i et isoleret miljø: ingen hooks, ingen værdier udefra – kun props.
 */
export type TourActivityProps = {
  title: string;
  /** Start i ms, justeret for pauser, så uret tæller rigtigt. */
  startMs: number;
  paused: boolean;
  /** Fx "12:34" – vises, når turen er sat på pause. */
  elapsedText: string;
  distance: string;
  distanceLabel: string;
  second: string;
  secondLabel: string;
  pausedLabel: string;
};

const TourActivity = (props: TourActivityProps) => {
  'widget';
  const purple = '#7C4BD3';
  const clock = props.paused ? (
    <Text modifiers={[font({ size: 34, weight: 'bold', design: 'rounded' })]}>{props.elapsedText}</Text>
  ) : (
    <Text date={new Date(props.startMs)} dateStyle="timer" modifiers={[font({ size: 34, weight: 'bold', design: 'rounded' })]} />
  );
  const smallClock = props.paused ? (
    <Text>{props.elapsedText}</Text>
  ) : (
    <Text date={new Date(props.startMs)} dateStyle="timer" />
  );
  return {
    banner: (
      <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 16 })]}>
        <HStack>
          <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(purple)]}>{props.title}</Text>
          <Spacer />
          {props.paused ? <Text modifiers={[font({ size: 13, weight: 'semibold' })]}>{props.pausedLabel}</Text> : null}
        </HStack>
        <HStack alignment="bottom" spacing={20}>
          {clock}
          <VStack alignment="leading" spacing={0}>
            <Text modifiers={[font({ size: 20, weight: 'semibold' })]}>{props.distance}</Text>
            <Text modifiers={[font({ size: 12 })]}>{props.distanceLabel}</Text>
          </VStack>
          <VStack alignment="leading" spacing={0}>
            <Text modifiers={[font({ size: 20, weight: 'semibold' })]}>{props.second}</Text>
            <Text modifiers={[font({ size: 12 })]}>{props.secondLabel}</Text>
          </VStack>
        </HStack>
      </VStack>
    ),
    compactLeading: <Text modifiers={[foregroundStyle(purple)]}>{props.distance}</Text>,
    compactTrailing: smallClock,
    minimal: <Text modifiers={[font({ size: 12 })]}>{props.distance}</Text>,
    expandedLeading: (
      <VStack alignment="leading" spacing={0}>
        <Text modifiers={[font({ size: 20, weight: 'semibold' })]}>{props.distance}</Text>
        <Text modifiers={[font({ size: 12 })]}>{props.distanceLabel}</Text>
      </VStack>
    ),
    expandedTrailing: (
      <VStack alignment="trailing" spacing={0}>
        <Text modifiers={[font({ size: 20, weight: 'semibold' })]}>{props.second}</Text>
        <Text modifiers={[font({ size: 12 })]}>{props.secondLabel}</Text>
      </VStack>
    ),
    expandedBottom: clock,
  };
};

export default createLiveActivity('TourActivity', TourActivity);
