import { HStack, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, padding, tint } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity } from 'expo-widgets';

/**
 * Live Activity på låseskærmen og i Dynamic Island under et styrkepas (kun iPhone).
 * Viser samlet tid, sæt, næste øvelse og pausen mellem sæt.
 * Komponenten kører i et isoleret miljø: ingen hooks, ingen værdier udefra – kun props.
 * Ure tæller selv i iOS, så de passer, selvom appen ikke kører, mens telefonen er låst.
 */
export type WorkoutActivityProps = {
  title: string;
  /** Hvornår passet startede (ms). */
  startMs: number;
  /** Fx "6/16". */
  sets: string;
  setsLabel: string;
  /** Fx "Næste: Bænkpres". Tom, når alle sæt er klaret. */
  next: string;
  /** Pausen mellem sæt. restEndMs <= restStartMs = ingen pause. */
  restStartMs: number;
  restEndMs: number;
  restLabel: string;
};

const WorkoutActivity = (props: WorkoutActivityProps) => {
  'widget';
  const purple = '#7C4BD3';
  const resting = props.restEndMs > props.restStartMs;
  const restRange = { lower: new Date(props.restStartMs), upper: new Date(props.restEndMs) };
  const total = (size: number) => (
    <Text date={new Date(props.startMs)} dateStyle="timer" modifiers={[font({ size, weight: 'bold', design: 'rounded' })]} />
  );
  // Tæller ned og stopper på 0:00 af sig selv.
  const rest = (size: number) => (
    <Text timerInterval={restRange} countsDown modifiers={[font({ size, weight: 'bold', design: 'rounded' }), foregroundStyle(purple)]} />
  );
  return {
    banner: (
      <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 16 })]}>
        <HStack>
          <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(purple)]}>{props.title}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 13, weight: 'semibold' })]}>{`${props.sets} ${props.setsLabel}`}</Text>
        </HStack>
        <HStack alignment="bottom" spacing={20}>
          {total(34)}
          <Spacer />
          {resting ? (
            <VStack alignment="trailing" spacing={0}>
              {rest(24)}
              <Text modifiers={[font({ size: 12 })]}>{props.restLabel}</Text>
            </VStack>
          ) : null}
        </HStack>
        {resting ? <ProgressView timerInterval={restRange} countsDown modifiers={[tint(purple)]} /> : null}
        {props.next ? <Text modifiers={[font({ size: 14 })]}>{props.next}</Text> : null}
      </VStack>
    ),
    compactLeading: <Text modifiers={[foregroundStyle(purple)]}>{props.sets}</Text>,
    compactTrailing: resting ? rest(14) : total(14),
    minimal: resting ? rest(12) : <Text modifiers={[font({ size: 12 })]}>{props.sets}</Text>,
    expandedLeading: (
      <VStack alignment="leading" spacing={0}>
        <Text modifiers={[font({ size: 20, weight: 'semibold' })]}>{props.sets}</Text>
        <Text modifiers={[font({ size: 12 })]}>{props.setsLabel}</Text>
      </VStack>
    ),
    expandedTrailing: resting ? (
      <VStack alignment="trailing" spacing={0}>
        {rest(20)}
        <Text modifiers={[font({ size: 12 })]}>{props.restLabel}</Text>
      </VStack>
    ) : (
      total(20)
    ),
    expandedBottom: props.next ? <Text>{props.next}</Text> : total(28),
  };
};

export default createLiveActivity('WorkoutActivity', WorkoutActivity);
