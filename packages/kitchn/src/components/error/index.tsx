import React from "react";
import { RiErrorWarningLine, RiExternalLinkLine } from "react-icons/ri";
import styled, { DefaultTheme } from "styled-components";

import { withDecorator } from "../../hoc/with-decorator";
import { KitchnComponent, NormalSizes } from "../../types";
import Icon from "../icon";
import Text from "../text";

const ERROR_LINE_HEIGHT = 1.25;

const getErrorFontSize = (theme: DefaultTheme, size?: NormalSizes) => {
  switch (size) {
    case "small":
      return theme.size.tiny;
    case "large":
      return theme.size.normal;
    case "normal":
    default:
      return theme.size.small;
  }
};

type Props = {
  /**
   * The label of the error.
   * @default true
   */
  label?: boolean | string;

  /**
   * The size of the error.
   * @default "normal"
   */
  size?: NormalSizes;

  error?: { message: string; action?: string; link?: string };
};

export type ErrorProps = KitchnComponent<Props>;

const ErrorComponent = styled(
  ({ label = true, size, error, children, ...props }: ErrorProps) => {
    return (
      <div role={"alert"} aria-live={"assertive"} {...props}>
        <ErrorIconContainer $size={size}>
          <Icon
            icon={RiErrorWarningLine}
            accent={"danger"}
            size={size === "small" ? 15 : size === "large" ? 20 : 18}
          />
        </ErrorIconContainer>
        <ErrorTextContainer>
          <ErrorText
            size={size}
            accent={"danger"}
            lineHeight={ERROR_LINE_HEIGHT}
          >
            {label && (
              <ErrorLabel>
                {typeof label === "string" ? label : "Error"}
                {label ? ": " : ""}
              </ErrorLabel>
            )}
            <ErrorContent>{error ? error.message : children}</ErrorContent>
            {error && (
              <ErrorAction
                href={error.link}
                target={"_blank"}
                rel={"noopener noreferrer"}
              >
                {error.action}
                <ErrorActionIcon
                  accent={"danger"}
                  icon={RiExternalLinkLine}
                  size={size}
                />
              </ErrorAction>
            )}
          </ErrorText>
        </ErrorTextContainer>
      </div>
    );
  },
)<ErrorProps>`
  display: flex;
  align-items: flex-start;
  line-height: 1;

  *,
  *::before,
  *::after {
    box-sizing: inherit;
  }
`;

export const ErrorIconContainer = styled.div<{ $size?: ErrorProps["size"] }>`
  display: flex;
  align-items: center;
  flex-shrink: 0;
  height: ${ERROR_LINE_HEIGHT}em;
  font-size: ${({ theme, $size }) => getErrorFontSize(theme, $size)};
`;

export const ErrorTextContainer = styled.div`
  margin-left: 8px;
`;

export const ErrorText = styled(Text)<{ size: ErrorProps["size"] }>`
  font-size: ${(props) => getErrorFontSize(props.theme, props.size)};
  word-break: break-word;
`;

export const ErrorLabel = styled.b`
  font-size: inherit;
  font-weight: ${({ theme }) => theme.weight.semiBold};
  color: ${({ theme }) => theme.colors.accent.danger};
`;

export const ErrorContent = styled.span`
  font-size: inherit;
  font-family: inherit;
  color: ${({ theme }) => theme.colors.accent.danger};
`;

export const ErrorAction = styled.a`
  display: inline-flex;
  font-size: inherit;
  color: inherit;
  margin-left: ${({ theme }) => theme.gap.tiny};
  background-image: linear-gradient(currentColor, currentColor);
  background-size: 100% 1px;
  background-position: 0 100%;
  background-repeat: no-repeat;
`;

export const ErrorActionIcon = styled(Icon)`
  margin-left: ${({ theme }) => theme.gap.tiny};
`;

ErrorComponent.displayName = "KitchnError";
export const Error = withDecorator(ErrorComponent);
export default Error;
