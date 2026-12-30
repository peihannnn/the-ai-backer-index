// Turns the pictures of record.mjs and the music into a film, and a short silent loop, with the encoders every Mac has.
// encode <frames.json> <music.wav> <film.mp4> [loop.gif]          and, to look at the result: encode <film.mp4> <stills.jpg> <second> <second> …
#import <AVFoundation/AVFoundation.h>
#import <ImageIO/ImageIO.h>
static CGImageRef load(NSString *file) { CGImageSourceRef s = CGImageSourceCreateWithURL((__bridge CFURLRef)[NSURL fileURLWithPath:file], NULL); CGImageRef i = CGImageSourceCreateImageAtIndex(s, 0, NULL); CFRelease(s); return i; }
static NSArray *frames; static NSUInteger at = 0;
/// The picture that was on the screen at this moment.
static CGImageRef shown(double t) { while (at + 1 < frames.count && [frames[at + 1][@"t"] doubleValue] <= t) at++; return load(frames[at][@"file"]); }
static int stills(NSArray<NSString *> *a) {
  AVAssetImageGenerator *g = [AVAssetImageGenerator assetImageGeneratorWithAsset:[AVURLAsset URLAssetWithURL:[NSURL fileURLWithPath:a[1]] options:nil]]; g.requestedTimeToleranceBefore = g.requestedTimeToleranceAfter = kCMTimeZero;
  CGImageRef one = [g copyCGImageAtTime:kCMTimeZero actualTime:NULL error:NULL]; BOOL tall = CGImageGetHeight(one) > CGImageGetWidth(one);
  int n = (int)a.count - 3, w = tall ? 378 : 960, h = tall ? 672 : 540, cols = tall ? 5 : 2, rows = (n + cols - 1) / cols; CGColorSpaceRef space = CGColorSpaceCreateWithName(kCGColorSpaceSRGB); CGContextRef c = CGBitmapContextCreate(NULL, w * cols, h * rows, 8, 0, space, (uint32_t)kCGImageAlphaNoneSkipLast);
  for (int i = 0; i < n; i++) { CGImageRef m = [g copyCGImageAtTime:CMTimeMakeWithSeconds(a[i + 3].doubleValue, 600) actualTime:NULL error:NULL]; if (m) { CGContextDrawImage(c, CGRectMake(i % cols * w, h * (rows - 1 - i / cols), w, h), m); CGImageRelease(m); } }
  CGImageDestinationRef d = CGImageDestinationCreateWithURL((__bridge CFURLRef)[NSURL fileURLWithPath:a[2]], CFSTR("public.jpeg"), 1, NULL); CGImageDestinationAddImage(d, CGBitmapContextCreateImage(c), NULL); return !CGImageDestinationFinalize(d);
}
int main(void) { @autoreleasepool {
  NSArray<NSString *> *a = NSProcessInfo.processInfo.arguments; if ([a[1] hasSuffix:@".mp4"]) return stills(a);
  NSDictionary *film = [NSJSONSerialization JSONObjectWithData:[NSData dataWithContentsOfFile:a[1]] options:0 error:NULL]; frames = film[@"frames"];
  CGImageRef first = shown(0); size_t w = CGImageGetWidth(first), h = CGImageGetHeight(first); CGImageRelease(first); int fps = 30; CGColorSpaceRef space = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
  NSURL *sound = [NSURL fileURLWithPath:a[2]], *url = [NSURL fileURLWithPath:a[3]]; [NSFileManager.defaultManager removeItemAtURL:url error:NULL];
  AVAssetWriter *writer = [AVAssetWriter assetWriterWithURL:url fileType:AVFileTypeMPEG4 error:NULL]; writer.shouldOptimizeForNetworkUse = YES;
  AVAssetWriterInput *input = [AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeVideo outputSettings:@{ AVVideoCodecKey: AVVideoCodecTypeH264, AVVideoWidthKey: @(w), AVVideoHeightKey: @(h),
    AVVideoCompressionPropertiesKey: @{ AVVideoAverageBitRateKey: h > w ? @5000000 : @1500000, AVVideoMaxKeyFrameIntervalKey: @150, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel } }];
  AVAssetWriterInputPixelBufferAdaptor *pixels = [AVAssetWriterInputPixelBufferAdaptor assetWriterInputPixelBufferAdaptorWithAssetWriterInput:input sourcePixelBufferAttributes:@{ (id)kCVPixelBufferPixelFormatTypeKey: @(kCVPixelFormatType_32BGRA), (id)kCVPixelBufferWidthKey: @(w), (id)kCVPixelBufferHeightKey: @(h) }];
  AVAssetWriterInput *ear = [AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeAudio outputSettings:@{ AVFormatIDKey: @(kAudioFormatMPEG4AAC), AVSampleRateKey: @44100, AVNumberOfChannelsKey: @2, AVEncoderBitRateKey: @160000 }];
  AVAsset *song = [AVURLAsset URLAssetWithURL:sound options:nil]; AVAssetReader *reader = [AVAssetReader assetReaderWithAsset:song error:NULL]; AVAssetReaderTrackOutput *notes = [AVAssetReaderTrackOutput assetReaderTrackOutputWithTrack:[song tracksWithMediaType:AVMediaTypeAudio][0] outputSettings:@{ AVFormatIDKey: @(kAudioFormatLinearPCM) }]; [reader addOutput:notes]; [reader startReading];
  dispatch_semaphore_t heard = dispatch_semaphore_create(0);
  [writer addInput:input]; [writer addInput:ear]; [writer startWriting]; [writer startSessionAtSourceTime:kCMTimeZero];
  // Picture and sound are written side by side, each when the film has room for it.
  [ear requestMediaDataWhenReadyOnQueue:dispatch_queue_create("sound", NULL) usingBlock:^{ while (ear.readyForMoreMediaData) { CMSampleBufferRef b = [notes copyNextSampleBuffer]; if (!b) { [ear markAsFinished]; dispatch_semaphore_signal(heard); return; } [ear appendSampleBuffer:b]; CFRelease(b); } }];
  int count = [frames.lastObject[@"t"] doubleValue] * fps;
  for (int n = 0; n < count; n++) @autoreleasepool {
    while (!input.readyForMoreMediaData) usleep(2000);
    CVPixelBufferRef b; CVPixelBufferPoolCreatePixelBuffer(NULL, pixels.pixelBufferPool, &b); CVPixelBufferLockBaseAddress(b, 0);
    CGContextRef c = CGBitmapContextCreate(CVPixelBufferGetBaseAddress(b), w, h, 8, CVPixelBufferGetBytesPerRow(b), space, (uint32_t)kCGImageAlphaPremultipliedFirst | (uint32_t)kCGBitmapByteOrder32Little); CGImageRef i = shown((double)n / fps);
    CGContextDrawImage(c, CGRectMake(0, 0, w, h), i); CGImageRelease(i); CGContextRelease(c); CVPixelBufferUnlockBaseAddress(b, 0); [pixels appendPixelBuffer:b withPresentationTime:CMTimeMake(n, fps)]; CVPixelBufferRelease(b);
  }
  [input markAsFinished]; dispatch_semaphore_wait(heard, DISPATCH_TIME_FOREVER); dispatch_semaphore_t done = dispatch_semaphore_create(0); [writer finishWritingWithCompletionHandler:^{ dispatch_semaphore_signal(done); }]; dispatch_semaphore_wait(done, DISPATCH_TIME_FOREVER);
  if (writer.status != AVAssetWriterStatusCompleted) { NSLog(@"The film was not written: %@", writer.error); return 1; }

  if (a.count < 5) return 0;
  double pace = 8, from = [film[@"gif"][0] doubleValue], to = [film[@"gif"][1] doubleValue]; size_t gw = 800, gh = h * gw / w; int steps = MAX(1, (int)((to - from) * pace)); at = 0;
  CGImageDestinationRef gif = CGImageDestinationCreateWithURL((__bridge CFURLRef)[NSURL fileURLWithPath:a[4]], CFSTR("com.compuserve.gif"), steps, NULL);
  CGImageDestinationSetProperties(gif, (__bridge CFDictionaryRef)@{ (id)kCGImagePropertyGIFDictionary: @{ (id)kCGImagePropertyGIFLoopCount: @0 } });
  for (int n = 0; n < steps; n++) @autoreleasepool {
    CGContextRef c = CGBitmapContextCreate(NULL, gw, gh, 8, 0, space, (uint32_t)kCGImageAlphaNoneSkipLast); CGContextSetInterpolationQuality(c, kCGInterpolationHigh); CGImageRef i = shown(from + n / pace); CGContextDrawImage(c, CGRectMake(0, 0, gw, gh), i); CGImageRelease(i);
    CGImageRef small = CGBitmapContextCreateImage(c); CGContextRelease(c); CGImageDestinationAddImage(gif, small, (__bridge CFDictionaryRef)@{ (id)kCGImagePropertyGIFDictionary: @{ (id)kCGImagePropertyGIFUnclampedDelayTime: @(1 / pace) } }); CGImageRelease(small);
  }
  return !CGImageDestinationFinalize(gif);
} }
