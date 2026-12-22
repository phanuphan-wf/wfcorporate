import React, { forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import Axios from "axios";
import useHeader from "../../../hook/useHeader";
import { dataContext } from "../addNewSign";

export default forwardRef(function SignInput(props, ref) {
  const { cusID, uploadC, signnameC, editlistC, savingSignC } = useContext(dataContext);
  const [, setUpload] = uploadC;
  const localSaving = useState(false);
  const [saving, setSaving] = savingSignC || localSaving;
  const savingRef = useRef(false);
  const signatureInput = useRef(null);
  const pictureInput = useRef(null);
  const [error, setError] = useState("");

  const url = process.env.REACT_APP_API_URI + process.env.REACT_APP_ctm;
  const bearer = useHeader();
  Axios.defaults.headers.common = {
    Authorization: "Bearer " + bearer,
  };

  const { BlobServiceClient } = require("@azure/storage-blob");

  const [signname, setSignname] = signnameC;

  const initSignname = {
    billing: false,
    contact: false,
    customerID: 0,
    name: "",
    personalID: "",
    picture: 0,
    position: "",
    sign: false,
    signature: 0,
    tel: "",
    line: "",
    email: "",
  };

  const clearData = () => {
    setSignname(initSignname);
    setSignature({});
    setPicture({});
    if (signatureInput.current) signatureInput.current.value = "";
    if (pictureInput.current) pictureInput.current.value = "";
    setEditlist(false);
    setError("");
  };

  const addSignname = async () => {
    if (savingRef.current) return false;
    if (props.wizard && !String(signname.name ?? "").trim()) {
      setError("Name is required.");
      return false;
    }
    if (!cusID) {
      setError("Customer is not ready.");
      return false;
    }
    if (signature.file != undefined) {
      if (signature.type != ".jpg") {
        alert('Please upload signature file "jpg" format only');
        return false;
      }
      if (signature.size > 110000) {
        alert("Please upload file size not exceed 100KB");
        return false;
      }
    }

    if (picture.file != undefined) {
      if (picture.type != ".jpg") {
        alert('Please upload signature file "jpg" format only');
        return false;
      }
      if (picture.size > 520000) {
        alert("Please upload file size not exceed 500KB");
        return false;
      }
    }
    let data = {
      ...signname,
      name: props.wizard ? signname.name.trim() : signname.name,
      line: (signname.line ?? "").trim() || null,
      email: (signname.email ?? "").trim() || null,
    };
    data.customerID = cusID;
    data.signature =
      signature.file != undefined
        ? signature.p_name.toString()
        : editlist
        ? signname.signature
        : "0";
    data.picture =
      picture.file != undefined
        ? picture.p_name.toString()
        : editlist
        ? signname.picture
        : "0";

    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      const response = editlist
        ? await Axios.put(url + "/editSignname", data)
        : await Axios.post(url + "/addSignname", data);
      if (!(response.status >= 200 && response.status < 300)) throw new Error("Unexpected save response");
      clearData();
      setUpload(prev => !prev);
      if (signature.file) {
        try {
          await uploadPic(signature.file, signature.p_name + signature.type, "solution-signature");
          if (editlist && signname.signature && String(signname.signature) !== "0" && signname.signature !== data.signature) {
            await deletePic(signname.signature + ".jpg", "solution-signature");
          }
        } catch {
          setError("Contact was saved, but its signature could not be updated. Please edit the contact instead of adding it again.");
          return false;
        }
      }
      return true;
    } catch (err) {
      const status = err.response?.status;
      setError(`Unable to save contact${status ? ` (HTTP ${status})` : ""}.`);
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  async function uploadPic(pic, name, folder) {
    const containerName = folder;

    let key = process.env.REACT_APP_sol_sign;

    const blobService = new BlobServiceClient(
      `https://worldfair.blob.core.windows.net/?${key}`
    );

    const containerClient = blobService.getContainerClient(containerName);
    const blobClient = containerClient.getBlockBlobClient(name);
    const options = { blobHTTPHeaders: { blobContentType: pic.type } };
    await blobClient.uploadData(pic, options);
  }

  async function deletePic(name, folder) {
    const containerName = folder;

    let key = process.env.REACT_APP_sol_sign;

    const blobService = new BlobServiceClient(
      `https://worldfair.blob.core.windows.net/?${key}`
    );

    const containerClient = blobService.getContainerClient(containerName);
    const blobClient = containerClient.getBlockBlobClient(name);
    await blobClient.delete();
  }

  const [signature, setSignature] = useState({});

  const [picture, setPicture] = useState({});

  const [editlist, setEditlist] = editlistC;

  useEffect(() => {
    if (!editlist) {
      setSignature({});
      setPicture({});
      if (signatureInput.current) signatureInput.current.value = "";
      if (pictureInput.current) pictureInput.current.value = "";
    }
  }, [editlist]);

  const pending = editlist || [signname.name, signname.position, signname.tel, signname.personalID, signname.line, signname.email].some(value => String(value ?? "").trim()) || !!signature.file || !!picture.file;
  const valid = !pending || !!String(signname.name ?? "").trim();
  useEffect(() => {
    props.onPendingChange?.({ pending, valid });
  }, [pending, valid, props.onPendingChange]);
  useImperativeHandle(ref, () => ({ savePending: () => pending ? addSignname() : Promise.resolve(true) }));

  return (
    <fieldset disabled={saving} id="signName" className="mt-4 min-w-0">
      <div className=" flex justify-between max-md:flex-wrap items-start">
        <div id="sign-input" className="flex flex-col gap-2">
          <div className="sm:flex items-center gap-2">
            <label htmlFor="name" className="block">
              Name{props.wizard ? " *" : ""} :
            </label>
            <input
              id="name"
              required={props.wizard}
              onChange={(e) =>
                setSignname({ ...signname, name: e.target.value })
              }
              value={signname.name}
            />
          </div>
          <div className="sm:flex items-center gap-2">
            <label htmlFor="position" className="block">
              Position :
            </label>
            <input
              id="position"
              onChange={(e) =>
                setSignname({ ...signname, position: e.target.value })
              }
              value={signname.position}
            />
          </div>
          <div className="sm:flex items-center gap-2">
            <label htmlFor="tel" className="block">
              Telephone :
            </label>
            <input
              id="tel"
              onChange={(e) =>
                setSignname({ ...signname, tel: e.target.value })
              }
              value={signname.tel}
            />
          </div>
          <div className="sm:flex items-center gap-2">
            <label htmlFor="signLine" className="block">
              LINE :
            </label>
            <input
              id="signLine"
              type="text"
              maxLength={100}
              className="w-full sm:w-auto min-w-0"
              onChange={(e) =>
                setSignname({ ...signname, line: e.target.value })
              }
              value={signname.line ?? ""}
            />
          </div>
          <div className="sm:flex items-center gap-2">
            <label htmlFor="signEmail" className="block">
              Email :
            </label>
            <input
              id="signEmail"
              type="email"
              maxLength={254}
              className="w-full sm:w-auto min-w-0"
              onChange={(e) =>
                setSignname({ ...signname, email: e.target.value })
              }
              value={signname.email ?? ""}
            />
          </div>
          <div className="sm:flex items-center gap-2">
            <label htmlFor="pid" className="block">
              Personal ID :
            </label>
            <input
              id="pid"
              onChange={(e) =>
                setSignname({ ...signname, personalID: e.target.value })
              }
              value={signname.personalID}
            />
          </div>
          <div className="sm:flex items-center gap-2">
            <label htmlFor="signPix" className="block">
              Signature :
            </label>
            <input
              id="signPix"
              ref={signatureInput}
              type="file"
              className="text-sm border-[#b3b3b3]"
              onChange={(e) =>
                setSignature(e.target.files[0] ? {
                  ...signature,
                  name: e.target.files[0].name,
                  file: e.target.files[0],
                  p_name: Date.now() + cusID,
                  size: e.target.files[0].size,
                  type: e.target.files[0].name.substring(
                    e.target.files[0].name.lastIndexOf(".")
                  ),
                } : {})
              }
            />
          </div>
          <div className="sm:flex items-center gap-2">
            <label htmlFor="cusPix" className="block">
              Picture :
            </label>
            <input
              id="cusPix"
              ref={pictureInput}
              type="file"
              className="text-sm border-[#b3b3b3]"
              onChange={(e) =>
                setPicture(e.target.files[0] ? {
                  ...picture,
                  name: e.target.files[0].name,
                  file: e.target.files[0],
                  p_name: Date.now() + cusID,
                  size: e.target.files[0].size,
                  type: e.target.files[0].name.substring(
                    e.target.files[0].name.lastIndexOf(".")
                  ),
                } : {})
              }
            />
          </div>
        </div>

        {signature.file != undefined ? (
          <div>
            <div>Signature Spacimen</div>
            <div className="max-w-[120px] max-h-[100px] mt-2">
              <img
                src={URL.createObjectURL(signature.file)}
                alt="signature"
                className="object-contain object-center w-full max-h-[100px]"
              />
            </div>
          </div>
        ) : (
          editlist && (
            <div>
              <div>Signature Spacimen</div>
              <div className="max-w-[120px] max-h-[100px] mt-2">
                <img
                  src={
                    "https://worldfair.blob.core.windows.net/solution-signature/" +
                    signname.signature +
                    ".jpg"
                  }
                  alt="signature"
                  className="object-contain object-center w-full max-h-[100px]"
                />
              </div>
            </div>
          )
        )}
        {picture.file != undefined && (
          <div>
            <div>Sign Person Picture</div>
            <div className="max-w-[188px] max-h-[250px] mt-2">
              <img
                src={URL.createObjectURL(picture.file)}
                alt="Picture"
                className="object-contain object-center w-full max-h-[250px]"
              />
            </div>
          </div>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-red-600 mt-2">{error}</p>}
      <div className="w-full flex justify-between mt-2">
        <button type="button" className="btn-primary px-2" onClick={clearData}>
          Clear Data
        </button>
        <button
          className={`${props.wizard ? "border border-blue-300 text-blue-700 rounded-md hover:bg-blue-50 disabled:opacity-50 py-1" : "btn-green"} px-3 ${
            !props.wizard && editlist
              ? "border-yellow-500 bg-yellow-500 hover:border-yellow-500 hover:text-yellow-500"
              : ""
          }`}
          type="button" disabled={saving || !cusID || (props.wizard && (!pending || !valid))}
          onClick={() => addSignname()}
        >
          {saving ? "Saving..." : editlist ? (props.wizard ? "Save Changes" : "Edit Data") : (props.wizard ? "Save & Add Another" : "Submit")}
        </button>
      </div>
    </fieldset>
  );
});
