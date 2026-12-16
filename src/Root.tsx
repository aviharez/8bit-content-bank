import { Folder } from "remotion";
import { CountTheClacks, CountTheClacksCover } from "./videos/count-the-clacks/CountTheClacks";
import { QuartzWatch, QuartzWatchCover } from "./videos/quartz-watch/QuartzWatch";
import { JupiterMoons, JupiterMoonsCover } from "./videos/jupiter-moons/JupiterMoons";
import { PendulumWave, PendulumWaveCover } from "./videos/pendulum-wave/PendulumWave";
import { GaltonBoard, GaltonBoardCover } from "./videos/galton-board/GaltonBoard";
import { HeartRate, HeartRateCover } from "./videos/heart-rate/HeartRate";
import { GlassResonance, GlassResonanceCover } from "./videos/glass-resonance/GlassResonance";
import { MachOne, MachOneCover } from "./videos/mach-one/MachOne";
import { EightBits, EightBitsCover } from "./videos/eight-bits/EightBits";
import { KeyLock, KeyLockCover } from "./videos/key-lock/KeyLock";
import { Speaker, SpeakerCover } from "./videos/speaker/Speaker";
import { GuitarString, GuitarStringCover } from "./videos/guitar-string/GuitarString";
import { Lightning, LightningCover } from "./videos/lightning/Lightning";
import { Birthday, BirthdayCover } from "./videos/birthday/Birthday";
import { MontyHall, MontyHallCover } from "./videos/monty-hall/MontyHall";
import { TheBeatFactory, TheBeatFactoryCover } from "./videos/the-beat-factory/TheBeatFactory";
import { BeatRace, BeatRaceCover } from "./videos/beat-race/BeatRace";
import { ComboLock, ComboLockCover } from "./videos/combo-lock/ComboLock";
import { FourStroke, FourStrokeCover } from "./videos/four-stroke/FourStroke";
import { ClawDuelComp, ClawDuelCover } from "./videos/claw-duel/ClawDuel";
import { SewingMachine, SewingMachineCover } from "./videos/sewing-machine/SewingMachine";
import { TopBattle, TopBattleCover } from "./videos/top-battle/TopBattle";
import { ColorMaze, ColorMazeCover } from "./videos/color-maze/ColorMaze";
import { LuggageLock, LuggageLockCover } from "./videos/luggage-lock/LuggageLock";
import { Elevator, ElevatorCover } from "./videos/elevator/Elevator";
import { DamBreak, DamBreakCover } from "./videos/dam-break/DamBreak";
import { Earthquake, EarthquakeCover } from "./videos/earthquake/Earthquake";
import { Submarine, SubmarineCover } from "./videos/submarine/Submarine";
import { Bridge, BridgeCover } from "./videos/bridge/Bridge";
import { VendingMachine, VendingMachineCover } from "./videos/vending-machine/VendingMachine";

// One folder per series; one registration per video. Entertainment series first, legacy science explainers after.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="bridge">
        <Bridge />
        <BridgeCover />
      </Folder>
      <Folder name="submarine">
        <Submarine />
        <SubmarineCover />
      </Folder>
      <Folder name="earthquake">
        <Earthquake />
        <EarthquakeCover />
      </Folder>
      <Folder name="dam-break">
        <DamBreak />
        <DamBreakCover />
      </Folder>
      <Folder name="elevator">
        <Elevator />
        <ElevatorCover />
      </Folder>
      <Folder name="vending-machine">
        <VendingMachine />
        <VendingMachineCover />
      </Folder>
      <Folder name="luggage-lock">
        <LuggageLock />
        <LuggageLockCover />
      </Folder>
      <Folder name="color-maze">
        <ColorMaze />
        <ColorMazeCover />
      </Folder>
      <Folder name="top-battle">
        <TopBattle />
        <TopBattleCover />
      </Folder>
      <Folder name="claw-duel">
        <ClawDuelComp />
        <ClawDuelCover />
      </Folder>
      <Folder name="sewing-machine">
        <SewingMachine />
        <SewingMachineCover />
      </Folder>
      <Folder name="four-stroke">
        <FourStroke />
        <FourStrokeCover />
      </Folder>
      <Folder name="combo-lock">
        <ComboLock />
        <ComboLockCover />
      </Folder>
      <Folder name="beat-race">
        <BeatRace />
        <BeatRaceCover />
      </Folder>
      <Folder name="beat-factory">
        <TheBeatFactory />
        <TheBeatFactoryCover />
      </Folder>
      <Folder name="the-sound-of-pi">
        <CountTheClacks />
        <CountTheClacksCover />
      </Folder>
      <Folder name="how-time-works">
        <QuartzWatch />
        <QuartzWatchCover />
      </Folder>
      <Folder name="orbits">
        <JupiterMoons />
        <JupiterMoonsCover />
      </Folder>
      <Folder name="every-wave">
        <PendulumWave />
        <PendulumWaveCover />
        <GlassResonance />
        <GlassResonanceCover />
        <MachOne />
        <MachOneCover />
        <Speaker />
        <SpeakerCover />
        <GuitarString />
        <GuitarStringCover />
      </Folder>
      <Folder name="probability">
        <GaltonBoard />
        <GaltonBoardCover />
        <Birthday />
        <BirthdayCover />
        <MontyHall />
        <MontyHallCover />
      </Folder>
      <Folder name="how-life-works">
        <HeartRate />
        <HeartRateCover />
      </Folder>
      <Folder name="how-computers-work">
        <EightBits />
        <EightBitsCover />
      </Folder>
      <Folder name="how-things-work">
        <KeyLock />
        <KeyLockCover />
      </Folder>
      <Folder name="how-nature-works">
        <Lightning />
        <LightningCover />
      </Folder>
    </>
  );
};
