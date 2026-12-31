import React from "react";
import styled from "styled-components";

import { withDecorator } from "../../hoc/with-decorator";
import { KitchnComponent, NormalSizes } from "../../types";

type Props = {
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  label?: React.ReactNode;
  size?: NormalSizes;
};

export type RadioProps = KitchnComponent<
  Props,
  React.InputHTMLAttributes<HTMLInputElement>
>;

const getControlSize = (size: NormalSizes = "normal") =>
  size === "small" ? 16 : size === "large" ? 24 : 20;

const RadioInput = styled.input`
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
`;

const RadioControl = styled.span<{ $size: NormalSizes }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-sizing: border-box;
  width: ${({ $size }) => getControlSize($size)}px;
  height: ${({ $size }) => getControlSize($size)}px;
  border: 1px solid ${({ theme }) => theme.colors.layout.light};
  border-radius: 50%;

  &::after {
    content: "";
    width: ${({ $size }) => getControlSize($size) / 2 - 2}px;
    height: ${({ $size }) => getControlSize($size) / 2 - 2}px;
    border-radius: 50%;
    background-color: ${({ theme }) => theme.colors.layout.lightest};
    transform: scale(0);
  }

  input:checked + & {
    border-color: ${({ theme }) => theme.colors.layout.lightest};
  }

  input:checked + &::after {
    transform: scale(1);
  }

  input:focus-visible + & {
    outline: 2px solid ${({ theme }) => theme.colors.accent.primary};
    outline-offset: 2px;
  }

  input:disabled + & {
    border-color: ${({ theme }) => theme.colors.layout.dark};
  }

  input:disabled + &::after {
    background-color: ${({ theme }) => theme.colors.text.light};
  }
`;

const ForwardedRadio = React.forwardRef<HTMLInputElement, RadioProps>(
  (
    {
      checked,
      children,
      className,
      defaultChecked,
      disabled = false,
      label,
      onChange,
      size = "normal",
      style,
      ...props
    }: RadioProps,
    ref: React.Ref<HTMLInputElement>,
  ) => {
    const isControlled = checked !== undefined;
    const content = label ?? children;

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled) {
        event.preventDefault();
        return;
      }

      onChange?.(event);
    };

    return (
      <label className={className} style={style}>
        <RadioInput
          ref={ref}
          {...props}
          type={"radio"}
          checked={isControlled ? checked : undefined}
          defaultChecked={isControlled ? undefined : defaultChecked}
          disabled={disabled}
          onChange={handleChange}
        />
        <RadioControl $size={size} aria-hidden={"true"} />
        {content !== undefined && content !== null && content}
      </label>
    );
  },
);

ForwardedRadio.displayName = "Radio";

const RadioComponent = styled(ForwardedRadio)<RadioProps>`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: ${({ size, theme }) =>
    size === "small" ? theme.gap.tiny : theme.gap.small};
  cursor: ${({ disabled }) => (disabled ? "not-allowed" : "pointer")};
  color: ${({ disabled, theme }) =>
    disabled ? theme.colors.text.light : theme.colors.text.lightest};
  font-family: ${({ theme }) => theme.family.primary};
  font-size: ${({ size, theme }) =>
    size === "small"
      ? theme.size.compact
      : size === "large"
        ? theme.size.medium
        : theme.size.normal};
  line-height: 1.5;
  user-select: none;

  &:hover input:not(:disabled):not(:checked) + ${RadioControl} {
    border-color: ${({ theme }) => theme.colors.layout.lighter};
  }
`;

RadioComponent.displayName = "KitchnRadio";
export const Radio = withDecorator(RadioComponent);
export default Radio;
