import { type FC, useEffect, useRef } from 'react';
import shader from './shaders.wgsl?raw';

const initialize = async (context: GPUCanvasContext) => {
  const adapter = await navigator.gpu.requestAdapter();

  const device = await adapter?.requestDevice();

  if (!device) {
    throw new Error('no device');
  }

  const format: GPUTextureFormat = 'bgra8unorm';

  context.configure({
    device,
    format,
  });

  const pipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: {
      module: device.createShaderModule({
        code: shader,
      }),
      entryPoint: 'vs_main',
    },
    fragment: {
      module: device.createShaderModule({
        code: shader,
      }),
      entryPoint: 'fs_main',
      targets: [
        {
          format,
        },
      ],
    },
    primitive: {
      topology: 'triangle-list',
    },
  });

  const commandEnconder = device.createCommandEncoder();
  const textureView = context.getCurrentTexture().createView();
  const renderPass = commandEnconder.beginRenderPass({
    colorAttachments: [
      {
        view: textureView,
        clearValue: {
          r: 0.5,
          g: 0.0,
          b: 0.25,
          a: 1.0,
        },
        loadOp: 'clear',
        storeOp: 'store',
      },
    ],
  });

  renderPass.setPipeline(pipeline);

  renderPass.draw(3, 1, 0, 0);

  renderPass.end();

  device.queue.submit([commandEnconder.finish()]);

  return device;
};

export const Basics: FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    const context = canvas?.getContext('webgpu');

    if (!context || !(context instanceof GPUCanvasContext)) {
      return;
    }

    const devicePromise = initialize(context);

    return () => {
      devicePromise.then((device) => device.destroy()).catch(() => {});
    };
  }, []);

  return (
    <main className="w-full px-4 pt-14 pb-8">
      <canvas ref={canvasRef} />
    </main>
  );
};
