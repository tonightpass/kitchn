import React from "react";
import styled from "styled-components";

import { handlePixelValue, withDecorator } from "../../hoc/with-decorator";
import { KitchnComponent } from "../../types";

type Props = {
  htmlWidth?: string | number;
  htmlHeight?: string | number;
  src: string;
  alt: string;
  objectFit?:
    | "cover"
    | "contain"
    | "fill"
    | "scale-down"
    | "inherit"
    | "initial"
    | "unset"
    | "none";
  /**
   * Optional caption displayed below the image.
   * Rendered inside a semantic `figcaption` and wrapped with the image in a `figure`.
   */
  caption?: React.ReactNode;
  /**
   * The spacing between the image and the caption. Numbers are treated as pixels.
   * @default theme.gap.small
   */
  captionSpacing?: number | string;
};

export type ImageProps = KitchnComponent<
  Props,
  React.ImgHTMLAttributes<HTMLImageElement>
>;

const Figure = styled.figure`
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  max-width: 100%;
  margin: 0;
`;

const Caption = styled.figcaption<{ $spacing?: string }>`
  max-width: 100%;
  margin-top: ${({ $spacing, theme }) => $spacing ?? theme.gap.small};
  color: ${({ theme }) => theme.colors.text.light};
  font-family: ${({ theme }) => theme.family.primary};
  font-size: ${({ theme }) => theme.size.small};
  line-height: 1.25;
  text-align: center;
`;

const ImageComponent = styled(
  ({
    src,
    alt,
    htmlWidth,
    htmlHeight,
    width: _width,
    height: _height,
    caption,
    captionSpacing,
    ...props
  }: ImageProps) => {
    const image = (
      <img
        src={src}
        alt={alt}
        width={htmlWidth}
        height={htmlHeight}
        draggable={false}
        {...props}
      />
    );

    // Keep the exact previous markup when no caption is provided.
    if (
      caption === undefined ||
      caption === null ||
      caption === false ||
      caption === ""
    ) {
      return image;
    }

    const spacing: string | undefined =
      captionSpacing !== undefined
        ? String(handlePixelValue(captionSpacing))
        : undefined;

    return (
      <Figure>
        {image}
        <Caption $spacing={spacing}>{caption}</Caption>
      </Figure>
    );
  },
)<ImageProps>`
  ${({ objectFit }) => objectFit && `object-fit: ${objectFit};`}
`;

ImageComponent.displayName = "KitchnImage";
export const Image = withDecorator(ImageComponent);
export default Image;
