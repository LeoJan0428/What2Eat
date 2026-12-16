import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { useAppTheme } from '../../theme';

export interface MunchIconProps {
  size?: number;
  color?: string;
}

export function UtensilsIcon({ size = 16, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d="M3 2V6.2C3 6.83652 3.25286 7.44697 3.70294 7.89706C4.15303 8.34714 4.76348 8.6 5.4 8.6C6.03652 8.6 6.64697 8.34714 7.09706 7.89706C7.54714 7.44697 7.8 6.83652 7.8 6.2V2M5.4 2V14M12.9 14V2C11.1 3 10.2 4.8 10.2 7.1V8.3H12.9"
        stroke={stroke}
        strokeWidth={1.45}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SparkleIcon({ size = 12, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const fill = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12" fill="none">
      <Path d="M6 0L7.55 4.45L12 6L7.55 7.55L6 12L4.45 7.55L0 6L4.45 4.45L6 0Z" fill={fill} />
    </Svg>
  );
}

export function PinIcon({ size = 21, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 21 21" fill="none">
      <Path
        d="M17.5 8.75C17.5 13.125 10.5 18.375 10.5 18.375C10.5 18.375 3.5 13.125 3.5 8.75C3.5 6.89348 4.2375 5.11301 5.55025 3.80025C6.86301 2.4875 8.64348 1.75 10.5 1.75C12.3565 1.75 14.137 2.4875 15.4497 3.80025C16.7625 5.11301 17.5 6.89348 17.5 8.75Z"
        stroke={stroke}
        strokeWidth={1.70625}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12.775 8.75C12.775 10.0064 11.7564 11.025 10.5 11.025C9.24355 11.025 8.225 10.0064 8.225 8.75C8.225 7.49355 9.24355 6.475 10.5 6.475C11.7564 6.475 12.775 7.49355 12.775 8.75Z"
        stroke={stroke}
        strokeWidth={1.70625}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function GpsIcon({ size = 17, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 17 17" fill="none">
      <Path
        d="M13.175 8.5C13.175 11.0819 11.0819 13.175 8.5 13.175C5.91807 13.175 3.825 11.0819 3.825 8.5C3.825 5.91807 5.91807 3.825 8.5 3.825C11.0819 3.825 13.175 5.91807 13.175 8.5Z"
        stroke={stroke}
        strokeWidth={1.38125}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9.91667 8.5C9.91667 9.2824 9.2824 9.91667 8.5 9.91667C7.7176 9.91667 7.08333 9.2824 7.08333 8.5C7.08333 7.7176 7.7176 7.08333 8.5 7.08333C9.2824 7.08333 9.91667 7.7176 9.91667 8.5Z"
        stroke={stroke}
        strokeWidth={1.38125}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M8.5 1.41667V3.54167M8.5 13.4583V15.5833M1.41667 8.5H3.54167M13.4583 8.5H15.5833"
        stroke={stroke}
        strokeWidth={1.38125}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SearchIcon({ size = 18, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Path
        d="M12.225 7.875C12.225 10.2774 10.2774 12.225 7.875 12.225C5.47256 12.225 3.525 10.2774 3.525 7.875C3.525 5.47256 5.47256 3.525 7.875 3.525C10.2774 3.525 12.225 5.47256 12.225 7.875Z"
        stroke={stroke}
        strokeWidth={1.4625}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M11.25 11.25L14.625 14.625"
        stroke={stroke}
        strokeWidth={1.4625}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ChevronRightIcon({ size = 16, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d="M6 4L10 8L6 12"
        stroke={stroke}
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function WalkIcon({ size = 18, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Path
        d="M11.25 3.3C11.25 4.04558 10.6456 4.65 9.9 4.65C9.15441 4.65 8.55 4.04558 8.55 3.3C8.55 2.55442 9.15441 1.95 9.9 1.95C10.6456 1.95 11.25 2.55442 11.25 3.3Z"
        stroke={stroke}
        strokeWidth={1.4625}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M5.25 9L8.25 6.9L9.75 6.45L11.325 8.925H13.875M9.6 6.525L8.55 11.175M8.55 11.175L11.7 12.675V15.75M8.55 11.175L6.975 13.65L4.5 15.75"
        stroke={stroke}
        strokeWidth={1.4625}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CheckIcon({ size = 13, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 13 13" fill="none">
      <Path
        d="M2.70833 6.5L5.14583 8.9375L10.2917 3.79167"
        stroke={stroke}
        strokeWidth={1.05625}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function BikeIcon({ size = 19, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 19 19" fill="none">
      <Path
        d="M7.125 13.0625C7.125 14.5928 5.88446 15.8333 4.35417 15.8333C2.82388 15.8333 1.58333 14.5928 1.58333 13.0625C1.58333 11.5322 2.82388 10.2917 4.35417 10.2917C5.88446 10.2917 7.125 11.5322 7.125 13.0625Z"
        stroke={stroke}
        strokeWidth={1.54375}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M17.4167 13.0625C17.4167 14.5928 16.1761 15.8333 14.6458 15.8333C13.1155 15.8333 11.875 14.5928 11.875 13.0625C11.875 11.5322 13.1155 10.2917 14.6458 10.2917C16.1761 10.2917 17.4167 11.5322 17.4167 13.0625Z"
        stroke={stroke}
        strokeWidth={1.54375}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M7.75833 7.52083L4.35417 13.0625H9.7375L7.75833 7.52083ZM7.75833 7.52083H7.8375H12.1125L14.6458 13.0625M7.75833 7.52083H5.4625M11.3208 5.14583H13.6958"
        stroke={stroke}
        strokeWidth={1.54375}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function BoltIcon({ size = 22, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const ink = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
      <Path
        d="M12.5583 1.83333L5.225 12.1917H10.5417L9.44167 20.1667L16.775 9.80833H11.4583L12.5583 1.83333Z"
        fill={ink}
        stroke={ink}
        strokeWidth={1.7875}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ArrowRightIcon({ size = 18, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Path
        d="M3.375 9H14.025M9.75 13.275L14.025 9L9.75 4.725"
        stroke={stroke}
        strokeWidth={1.4625}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function UsersIcon({ size = 22, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
      <Path
        d="M11 7.33333C11 8.85212 9.76878 10.0833 8.25 10.0833C6.73122 10.0833 5.5 8.85212 5.5 7.33333C5.5 5.81455 6.73122 4.58333 8.25 4.58333C9.76878 4.58333 11 5.81455 11 7.33333Z"
        stroke={stroke}
        strokeWidth={1.7875}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M3.20833 18.3333V16.9583C3.20833 15.8643 3.64293 14.8151 4.41652 14.0415C5.19011 13.2679 6.23932 12.8333 7.33333 12.8333H9.16667C10.2607 12.8333 11.3099 13.2679 12.0835 14.0415C12.8571 14.8151 13.2917 15.8643 13.2917 16.9583V18.3333M14.2083 4.58333C14.9377 4.58333 15.6372 4.87306 16.1529 5.38879C16.6686 5.90451 16.9583 6.60399 16.9583 7.33333C16.9583 8.06268 16.6686 8.76215 16.1529 9.27788C15.6372 9.7936 14.9377 10.0833 14.2083 10.0833M15.125 13.0167C16.1299 13.1488 17.0536 13.6384 17.7269 14.396C18.4003 15.1535 18.7783 16.1282 18.7917 17.1417V18.3333"
        stroke={stroke}
        strokeWidth={1.7875}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function LockIcon({ size = 17, color }: MunchIconProps): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 17 17" fill="none">
      <Path
        d="M3.54167 7.08333H13.4583C14.2407 7.08333 14.875 7.7176 14.875 8.5V13.4583C14.875 14.2407 14.2407 14.875 13.4583 14.875H3.54167C2.75926 14.875 2.125 14.2407 2.125 13.4583V8.5C2.125 7.7176 2.75926 7.08333 3.54167 7.08333Z"
        stroke={stroke}
        strokeWidth={1.38125}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M5.66667 7.08333V4.95833C5.66667 4.20689 5.96518 3.48622 6.49653 2.95486C7.02788 2.42351 7.74855 2.125 8.5 2.125C9.25145 2.125 9.97212 2.42351 10.5035 2.95486C11.0348 3.48622 11.3333 4.20689 11.3333 4.95833V7.08333M8.5 10.2708V11.9"
        stroke={stroke}
        strokeWidth={1.38125}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SpeakerIcon({
  size = 18,
  active = false,
  color,
}: MunchIconProps & { active?: boolean }): React.ReactElement {
  const theme = useAppTheme();
  const stroke = color ?? theme.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path
        d="M9.5 4.5L5.6 7.6H3C2.44772 7.6 2 8.04772 2 8.6V11.4C2 11.9523 2.44772 12.4 3 12.4H5.6L9.5 15.5V4.5Z"
        stroke={stroke}
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {active ? (
        <>
          <Path
            d="M12.8 7.5C13.5 8.2 13.85 9.05 13.85 10C13.85 10.95 13.5 11.8 12.8 12.5"
            stroke={stroke}
            strokeWidth={1.65}
            strokeLinecap="round"
          />
          <Path
            d="M15.2 5.4C16.45 6.65 17.15 8.25 17.15 10C17.15 11.75 16.45 13.35 15.2 14.6"
            stroke={stroke}
            strokeWidth={1.65}
            strokeLinecap="round"
          />
        </>
      ) : (
        <Path
          d="M13 8.1C13.55 8.65 13.85 9.3 13.85 10C13.85 10.7 13.55 11.35 13 11.9"
          stroke={stroke}
          strokeWidth={1.65}
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
}
