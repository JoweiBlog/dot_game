import { Color, Label, Layers, Node, Sprite, SpriteFrame, TTFFont, UITransform } from 'cc';

const paddingX = 10;
const paddingY = 5;
const minWidth = 48;
const maxWidth = 144;
const tailWidth = 18;
const tailHeight = 8;
const tailOverlap = 2;

/** Runtime template reused by the battle scene for each visible speaker. */
export class EnemySpeechBubble {
  readonly node = new Node('EnemySpeechBubble');
  private readonly body: UITransform;
  private readonly tail: Node;
  private readonly label: Label;
  private readonly textBox: UITransform;

  constructor(parent: Node, bodyFrame: SpriteFrame, tailFrame: SpriteFrame, font: TTFFont | null) {
    this.node.layer = Layers.Enum.UI_2D;
    parent.addChild(this.node);
    this.node.addComponent(UITransform);

    const body = this.child('Body');
    const sprite = body.addComponent(Sprite);
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    sprite.type = Sprite.Type.SLICED;
    sprite.spriteFrame = bodyFrame;
    this.body = body.getComponent(UITransform)!;

    this.tail = this.child('Tail');
    const tail = this.tail.addComponent(Sprite);
    tail.sizeMode = Sprite.SizeMode.CUSTOM;
    tail.spriteFrame = tailFrame;
    this.tail.getComponent(UITransform)!.setContentSize(tailWidth, tailHeight);

    const text = this.child('Text');
    this.label = text.addComponent(Label);
    if (font) this.label.font = font;
    this.label.fontSize = 12;
    this.label.lineHeight = 16;
    this.label.horizontalAlign = Label.HorizontalAlign.CENTER;
    this.label.verticalAlign = Label.VerticalAlign.CENTER;
    this.label.color = new Color(58, 36, 23);
    this.textBox = text.getComponent(UITransform)!;
  }

  show(text: string, headX: number, tipY: number, minX: number, maxX: number, maxY: number) {
    this.node.active = true;
    if (this.label.string !== text) this.layout(text);

    const halfWidth = this.body.width / 2;
    const centerX = Math.max(minX + halfWidth, Math.min(maxX - halfWidth, headX));
    const topOffset = this.body.height / 2 + tailHeight - tailOverlap;
    this.node.setPosition(centerX, Math.min(tipY + topOffset, maxY - this.body.height / 2));
    const tailLimit = halfWidth - tailWidth / 2 - 8;
    this.tail.setPosition(
      Math.max(-tailLimit, Math.min(tailLimit, headX - centerX)),
      -this.body.height / 2 - tailHeight / 2 + tailOverlap,
    );
  }

  private layout(text: string) {
    this.label.overflow = Label.Overflow.NONE;
    this.label.string = text;
    this.label.updateRenderData(true);
    if (this.textBox.width > maxWidth - paddingX * 2) {
      this.label.overflow = Label.Overflow.RESIZE_HEIGHT;
      this.label.enableWrapText = true;
      this.textBox.width = maxWidth - paddingX * 2;
      this.label.updateRenderData(true);
    }
    this.body.setContentSize(
      Math.max(minWidth, this.textBox.width + paddingX * 2),
      Math.max(24, this.textBox.height + paddingY * 2),
    );
  }

  private child(name: string) {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    this.node.addChild(node);
    node.addComponent(UITransform);
    return node;
  }
}
