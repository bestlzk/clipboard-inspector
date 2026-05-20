#import <AppKit/AppKit.h>
#import <Foundation/Foundation.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#import <CoreFoundation/CoreFoundation.h>
#import <dispatch/dispatch.h>
#include <stdlib.h>
#include <string.h>

static void ci_run_on_main(void (^block)(void)) {
  if ([NSThread isMainThread]) {
    block();
    return;
  }
  dispatch_sync(dispatch_get_main_queue(), block);
}

static char* ci_strdup_utf8(NSString* s) {
  if (s == nil) {
    return NULL;
  }
  const char* c = [s UTF8String];
  if (c == NULL) {
    return NULL;
  }
  return strdup(c);
}

static NSDictionary* ci_error(NSString* code, NSString* message, NSDictionary* details) {
  NSMutableDictionary* body = [NSMutableDictionary dictionaryWithCapacity:3];
  if (code != nil) {
    body[@"code"] = code;
  }
  if (message != nil) {
    body[@"message"] = message;
  }
  if (details != nil) {
    body[@"details"] = details;
  }
  return @{@"error": body};
}

static void ci_set_err_json(char** errJSON, NSDictionary* errObj) {
  if (errJSON == NULL) {
    return;
  }
  NSError* e = nil;
  NSData* data = [NSJSONSerialization dataWithJSONObject:errObj options:0 error:&e];
  if (data == nil || e != nil) {
    *errJSON = ci_strdup_utf8(@"{\"error\":{\"code\":\"INTERNAL_ERROR\",\"message\":\"failed to encode error\"}}");
    return;
  }
  NSString* s = [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
  *errJSON = ci_strdup_utf8(s);
}

static NSPasteboard* ci_get_pasteboard(NSString* name, NSDictionary** errObj) {
  NSDictionary<NSString*, NSPasteboardName>* mapping = @{
    @"general": NSPasteboardNameGeneral,
    @"drag": NSPasteboardNameDrag,
    @"find": NSPasteboardNameFind,
    @"font": NSPasteboardNameFont,
    @"ruler": NSPasteboardNameRuler,
  };
  NSPasteboardName pbName = mapping[name];
  if (pbName == nil) {
    if (errObj != NULL) {
      *errObj = ci_error(@"PASTEBOARD_NOT_FOUND", [NSString stringWithFormat:@"pasteboard=%@ not supported", name], @{@"pasteboard": name ?: @""});
    }
    return nil;
  }
  return [NSPasteboard pasteboardWithName:pbName];
}

static NSString* ci_classify_type(NSString* t) {
  @try {
    if (@available(macOS 11.0, *)) {
      UTType* uti = [UTType typeWithIdentifier:t];
      if (uti != nil) {
        UTType* image = [UTType typeWithIdentifier:@"public.image"];
        UTType* text = [UTType typeWithIdentifier:@"public.text"];
        if (image != nil && [uti conformsToType:image]) {
          return @"image";
        }
        if (text != nil && [uti conformsToType:text]) {
          return @"text";
        }
      }
    }
  } @catch (NSException* _e) {
  }

  static NSSet<NSString*>* imageSet = nil;
  static NSSet<NSString*>* textSet = nil;
  static dispatch_once_t onceToken;
  dispatch_once(&onceToken, ^{
    imageSet = [NSSet setWithArray:@[@"public.png", @"public.jpeg", @"public.tiff", @"public.image"]];
    textSet = [NSSet setWithArray:@[@"public.utf8-plain-text", @"public.plain-text", @"public.html", @"public.rtf", @"public.text"]];
  });

  if ([imageSet containsObject:t]) {
    return @"image";
  }
  if ([textSet containsObject:t]) {
    return @"text";
  }
  return @"text";
}

char* CI_ReadPasteboardJSON(const char* name, char** errJSON) {
  __block char* ret = NULL;
  ci_run_on_main(^{
    @autoreleasepool {
      if (errJSON != NULL) {
        *errJSON = NULL;
      }
      if (name == NULL) {
        ci_set_err_json(errJSON, ci_error(@"READ_FAILED", @"pasteboard name is required", nil));
        ret = NULL;
        return;
      }

      NSString* pbNameStr = [NSString stringWithUTF8String:name];
      NSDictionary* pbErr = nil;
      NSPasteboard* pb = ci_get_pasteboard(pbNameStr, &pbErr);
      if (pb == nil) {
        ci_set_err_json(errJSON, pbErr ?: ci_error(@"READ_FAILED", @"failed to get pasteboard", nil));
        ret = NULL;
        return;
      }

      NSArray<NSPasteboardItem*>* items = [pb pasteboardItems];
      if (items == nil) {
        items = @[];
      }

      NSMutableArray* itemSnaps = [NSMutableArray arrayWithCapacity:[items count]];
      for (NSPasteboardItem* item in items) {
        NSArray<NSPasteboardType>* types = [item types];
        if (types == nil) {
          types = @[];
        }
        NSMutableArray* typeSnaps = [NSMutableArray arrayWithCapacity:[types count]];
        for (NSPasteboardType type in types) {
          NSString* typeStr = (NSString*)type;
          int size = -1;
          NSString* dataB64 = @"";

          NSData* dataObj = [item dataForType:typeStr];
          if (dataObj != nil) {
            NSUInteger len = [dataObj length];
            size = (len > INT_MAX) ? INT_MAX : (int)len;
            dataB64 = [dataObj base64EncodedStringWithOptions:0] ?: @"";
          } else {
            NSString* s = [item stringForType:typeStr];
            if (s != nil) {
              NSData* raw = [s dataUsingEncoding:NSUTF8StringEncoding] ?: [NSData data];
              NSUInteger len = [raw length];
              size = (len > INT_MAX) ? INT_MAX : (int)len;
              dataB64 = [raw base64EncodedStringWithOptions:0] ?: @"";
            } else {
              size = -1;
              dataB64 = @"";
            }
          }

          NSDictionary* typeSnap = @{
            @"type": typeStr ?: @"",
            @"category": ci_classify_type(typeStr ?: @""),
            @"data": dataB64 ?: @"",
            @"size": @(size),
          };
          [typeSnaps addObject:typeSnap];
        }

        NSDictionary* itemSnap = @{@"types": typeSnaps};
        [itemSnaps addObject:itemSnap];
      }

      NSDictionary* pbSnap = @{
        @"name": pbNameStr ?: @"",
        @"items": itemSnaps,
      };

      NSError* e = nil;
      NSData* json = [NSJSONSerialization dataWithJSONObject:pbSnap options:0 error:&e];
      if (json == nil || e != nil) {
        ci_set_err_json(errJSON, ci_error(@"READ_FAILED", @"failed to encode result", @{@"error": e ? [e localizedDescription] : @"unknown"}));
        ret = NULL;
        return;
      }
      NSString* out = [[NSString alloc] initWithData:json encoding:NSUTF8StringEncoding];
      ret = ci_strdup_utf8(out);
    }
  });
  return ret;
}

@interface CIPasteboardWriter : NSObject
@property(nonatomic, strong) NSPasteboard* pasteboard;
@property(nonatomic, strong) NSMutableArray<NSPasteboardItem*>* items;
@end

@implementation CIPasteboardWriter
@end

void* CI_WriterNew(const char* pasteboardName, char** errJSON) {
  __block void* ret = NULL;
  ci_run_on_main(^{
    @autoreleasepool {
      if (errJSON != NULL) {
        *errJSON = NULL;
      }
      if (pasteboardName == NULL) {
        ci_set_err_json(errJSON, ci_error(@"WRITE_FAILED", @"pasteboard name is required", nil));
        ret = NULL;
        return;
      }

      NSString* pbNameStr = [NSString stringWithUTF8String:pasteboardName];
      NSDictionary* pbErr = nil;
      NSPasteboard* pb = ci_get_pasteboard(pbNameStr, &pbErr);
      if (pb == nil) {
        ci_set_err_json(errJSON, pbErr ?: ci_error(@"WRITE_FAILED", @"failed to get pasteboard", nil));
        ret = NULL;
        return;
      }

      [pb clearContents];

      CIPasteboardWriter* w = [[CIPasteboardWriter alloc] init];
      w.pasteboard = pb;
      w.items = [NSMutableArray array];
      ret = (void*)CFBridgingRetain(w);
    }
  });
  return ret;
}

int CI_WriterAddItem(void* writer, char** errJSON) {
  __block int ret = -1;
  ci_run_on_main(^{
    @autoreleasepool {
      if (errJSON != NULL) {
        *errJSON = NULL;
      }
      if (writer == NULL) {
        ci_set_err_json(errJSON, ci_error(@"WRITE_FAILED", @"writer is null", nil));
        ret = -1;
        return;
      }
      CIPasteboardWriter* w = (CIPasteboardWriter*)CFBridgingRelease(CFRetain(writer));
      NSPasteboardItem* item = [[NSPasteboardItem alloc] init];
      [w.items addObject:item];
      ret = (int)([w.items count] - 1);
    }
  });
  return ret;
}

int CI_WriterSetTypeData(void* writer, int itemIndex, const char* type, const void* data, int dataLen, char** errJSON) {
  __block int ret = 1;
  ci_run_on_main(^{
    @autoreleasepool {
      if (errJSON != NULL) {
        *errJSON = NULL;
      }
      if (writer == NULL) {
        ci_set_err_json(errJSON, ci_error(@"WRITE_FAILED", @"writer is null", nil));
        ret = 1;
        return;
      }
      if (type == NULL) {
        ci_set_err_json(errJSON, ci_error(@"WRITE_FAILED", @"type is null", nil));
        ret = 1;
        return;
      }
      if (itemIndex < 0) {
        ci_set_err_json(errJSON, ci_error(@"WRITE_FAILED", @"itemIndex out of range", @{@"item": @(itemIndex)}));
        ret = 1;
        return;
      }

      CIPasteboardWriter* w = (CIPasteboardWriter*)CFBridgingRelease(CFRetain(writer));
      if ((NSUInteger)itemIndex >= [w.items count]) {
        ci_set_err_json(errJSON, ci_error(@"WRITE_FAILED", @"itemIndex out of range", @{@"item": @(itemIndex)}));
        ret = 1;
        return;
      }
      NSPasteboardItem* item = w.items[(NSUInteger)itemIndex];
      NSString* typeStr = [NSString stringWithUTF8String:type];
      NSData* nsData = nil;
      if (dataLen <= 0) {
        nsData = [NSData data];
      } else {
        nsData = [NSData dataWithBytes:data length:(NSUInteger)dataLen];
      }
      BOOL ok = [item setData:nsData forType:typeStr];
      if (!ok) {
        ci_set_err_json(errJSON, ci_error(@"WRITE_FAILED", @"setData_forType_ failed", @{@"type": typeStr ?: @""}));
        ret = 1;
        return;
      }
      ret = 0;
    }
  });
  return ret;
}

int CI_WriterCommit(void* writer, char** errJSON) {
  __block int ret = 1;
  ci_run_on_main(^{
    @autoreleasepool {
      if (errJSON != NULL) {
        *errJSON = NULL;
      }
      if (writer == NULL) {
        ci_set_err_json(errJSON, ci_error(@"WRITE_FAILED", @"writer is null", nil));
        ret = 1;
        return;
      }
      CIPasteboardWriter* w = (CIPasteboardWriter*)CFBridgingRelease(CFRetain(writer));
      if ([w.items count] == 0) {
        ret = 0;
        return;
      }
      BOOL ok = [w.pasteboard writeObjects:w.items];
      if (!ok) {
        ci_set_err_json(errJSON, ci_error(@"WRITE_FAILED", @"writeObjects_ failed", nil));
        ret = 1;
        return;
      }
      ret = 0;
    }
  });
  return ret;
}

void CI_WriterFree(void* writer) {
  @autoreleasepool {
    if (writer == NULL) {
      return;
    }
    CFRelease(writer);
  }
}
